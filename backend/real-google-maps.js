const https = require('https');

const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { action } = JSON.parse(event.body);

    switch (action) {
      case 'geocode':
        return await geocodeAddress(JSON.parse(event.body), headers);
      case 'reverse-geocode':
        return await reverseGeocode(JSON.parse(event.body), headers);
      case 'calculate-route':
        return await calculateRoute(JSON.parse(event.body), headers);
      case 'get-distance-matrix':
        return await getDistanceMatrix(JSON.parse(event.body), headers);
      case 'find-nearby-places':
        return await findNearbyPlaces(JSON.parse(event.body), headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
    }
  } catch (error) {
    console.error('Google Maps error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Maps service failed' }) };
  }
};

async function geocodeAddress(data, headers) {
  const { address } = data;
  
  if (!GOOGLE_MAPS_API_KEY) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Google Maps API key not configured' }) };
  }

  try {
    const encodedAddress = encodeURIComponent(address);
    const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${GOOGLE_MAPS_API_KEY}&region=DO&language=es`;

    const response = await makeHttpsRequest(url);
    const data = JSON.parse(response);

    if (data.status === 'OK' && data.results.length > 0) {
      const result = data.results[0];
      const location = result.geometry.location;

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          address: result.formatted_address,
          coordinates: {
            lat: location.lat,
            lng: location.lng
          },
          components: result.address_components,
          placeId: result.place_id,
          types: result.types,
          viewport: result.geometry.viewport
        })
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Address not found',
          status: data.status
        })
      };
    }
  } catch (error) {
    console.error('Geocoding error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Geocoding service error' }) };
  }
}

async function reverseGeocode(data, headers) {
  const { lat, lng } = data;

  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_MAPS_API_KEY}&language=es`;

    const response = await makeHttpsRequest(url);
    const result = JSON.parse(response);

    if (result.status === 'OK' && result.results.length > 0) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          address: result.results[0].formatted_address,
          components: result.results[0].address_components,
          placeId: result.results[0].place_id
        })
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Location not found'
        })
      };
    }
  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Reverse geocoding failed' }) };
  }
}

async function calculateRoute(data, headers) {
  const { origin, destination, waypoints, optimizeWaypoints = false } = data;

  try {
    let url = `https://maps.googleapis.com/maps/api/directions/json?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&key=${GOOGLE_MAPS_API_KEY}&language=es&region=DO`;

    if (waypoints && waypoints.length > 0) {
      const waypointsStr = waypoints.map(wp => encodeURIComponent(wp)).join('|');
      url += `&waypoints=${optimizeWaypoints ? 'optimize:true|' : ''}${waypointsStr}`;
    }

    const response = await makeHttpsRequest(url);
    const result = JSON.parse(response);

    if (result.status === 'OK' && result.routes.length > 0) {
      const route = result.routes[0];
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          route: {
            distance: route.legs.reduce((total, leg) => total + leg.distance.value, 0),
            duration: route.legs.reduce((total, leg) => total + leg.duration.value, 0),
            distanceText: route.legs.map(leg => leg.distance.text).join(', '),
            durationText: route.legs.map(leg => leg.duration.text).join(', '),
            polyline: route.overview_polyline.points,
            bounds: route.bounds,
            legs: route.legs.map(leg => ({
              distance: leg.distance,
              duration: leg.duration,
              startAddress: leg.start_address,
              endAddress: leg.end_address,
              startLocation: leg.start_location,
              endLocation: leg.end_location,
              steps: leg.steps.map(step => ({
                distance: step.distance,
                duration: step.duration,
                instructions: step.html_instructions.replace(/<[^>]*>/g, ''), // Remove HTML tags
                maneuver: step.maneuver
              }))
            }))
          },
          waypointOrder: result.routes[0].waypoint_order
        })
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Route not found',
          status: result.status
        })
      };
    }
  } catch (error) {
    console.error('Route calculation error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Route calculation failed' }) };
  }
}

async function getDistanceMatrix(data, headers) {
  const { origins, destinations } = data;

  try {
    const originsStr = origins.map(o => encodeURIComponent(o)).join('|');
    const destinationsStr = destinations.map(d => encodeURIComponent(d)).join('|');
    
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originsStr}&destinations=${destinationsStr}&key=${GOOGLE_MAPS_API_KEY}&language=es&region=DO`;

    const response = await makeHttpsRequest(url);
    const result = JSON.parse(response);

    if (result.status === 'OK') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          matrix: result.rows.map((row, originIndex) => ({
            origin: origins[originIndex],
            destinations: row.elements.map((element, destIndex) => ({
              destination: destinations[destIndex],
              distance: element.distance,
              duration: element.duration,
              status: element.status
            }))
          }))
        })
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Distance matrix calculation failed',
          status: result.status
        })
      };
    }
  } catch (error) {
    console.error('Distance matrix error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Distance matrix service failed' }) };
  }
}

async function findNearbyPlaces(data, headers) {
  const { lat, lng, radius = 5000, type = 'laundry' } = data;

  try {
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radius}&type=${type}&key=${GOOGLE_MAPS_API_KEY}&language=es`;

    const response = await makeHttpsRequest(url);
    const result = JSON.parse(response);

    if (result.status === 'OK') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          places: result.results.map(place => ({
            placeId: place.place_id,
            name: place.name,
            address: place.vicinity,
            location: place.geometry.location,
            rating: place.rating,
            priceLevel: place.price_level,
            types: place.types,
            openNow: place.opening_hours?.open_now,
            photos: place.photos?.map(photo => ({
              reference: photo.photo_reference,
              width: photo.width,
              height: photo.height
            }))
          })),
          nextPageToken: result.next_page_token
        })
      };
    } else {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Places search failed',
          status: result.status
        })
      };
    }
  } catch (error) {
    console.error('Places search error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Places search failed' }) };
  }
}

function makeHttpsRequest(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve(data);
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}
