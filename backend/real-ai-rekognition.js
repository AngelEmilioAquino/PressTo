const AWS = require('aws-sdk');

// Configure AWS Rekognition
const rekognition = new AWS.Rekognition({
  region: 'us-east-1'
});

// Configure S3 for image storage
const s3 = new AWS.S3({
  region: 'us-east-1'
});

const BUCKET_NAME = 'pressto-images-dev';

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Max-Age': '86400'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { photo_base64, garment_type, order_id } = JSON.parse(event.body);

    if (!photo_base64) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'No image provided' })
      };
    }

    // Convert base64 to buffer
    const imageBuffer = Buffer.from(photo_base64, 'base64');
    const imageKey = `orders/${order_id}/${Date.now()}.jpg`;

    // Upload image to S3
    await s3.putObject({
      Bucket: BUCKET_NAME,
      Key: imageKey,
      Body: imageBuffer,
      ContentType: 'image/jpeg'
    }).promise();

    // Analyze image with Rekognition
    const rekognitionResults = await Promise.all([
      // Detect labels (objects, scenes, activities)
      rekognition.detectLabels({
        Image: { Bytes: imageBuffer },
        MaxLabels: 20,
        MinConfidence: 70
      }).promise(),

      // Detect text in image
      rekognition.detectText({
        Image: { Bytes: imageBuffer }
      }).promise(),

      // Detect moderation labels (inappropriate content)
      rekognition.detectModerationLabels({
        Image: { Bytes: imageBuffer },
        MinConfidence: 60
      }).promise()
    ]);

    const [labelsResult, textResult, moderationResult] = rekognitionResults;

    // Process results
    const analysis = processRekognitionResults(
      labelsResult, 
      textResult, 
      moderationResult, 
      garment_type
    );

    // Store analysis in S3
    await s3.putObject({
      Bucket: BUCKET_NAME,
      Key: `analysis/${order_id}/${Date.now()}.json`,
      Body: JSON.stringify(analysis),
      ContentType: 'application/json'
    }).promise();

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        image_url: `https://${BUCKET_NAME}.s3.amazonaws.com/${imageKey}`,
        analysis: analysis,
        rekognition_raw: {
          labels: labelsResult.Labels,
          text: textResult.TextDetections,
          moderation: moderationResult.ModerationLabels
        }
      })
    };

  } catch (error) {
    console.error('Rekognition analysis error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'AI analysis failed',
        details: error.message
      })
    };
  }
};

function processRekognitionResults(labelsResult, textResult, moderationResult, expectedGarment) {
  // Clothing-related labels from Rekognition
  const clothingLabels = [
    'Clothing', 'Apparel', 'Shirt', 'T-Shirt', 'Dress', 'Pants', 'Jeans',
    'Jacket', 'Coat', 'Sweater', 'Blouse', 'Skirt', 'Shorts', 'Suit',
    'Uniform', 'Robe', 'Gown', 'Vest', 'Cardigan', 'Hoodie'
  ];

  // Fabric and material indicators
  const fabricLabels = [
    'Cotton', 'Silk', 'Wool', 'Leather', 'Denim', 'Linen', 'Polyester'
  ];

  // Stain and damage indicators
  const stainLabels = [
    'Stain', 'Dirt', 'Mud', 'Spot', 'Mark', 'Discoloration', 'Tear', 'Hole'
  ];

  // Process detected labels
  const detectedClothing = [];
  const detectedFabrics = [];
  const detectedStains = [];
  const allLabels = [];

  labelsResult.Labels.forEach(label => {
    allLabels.push({
      name: label.Name,
      confidence: label.Confidence
    });

    if (clothingLabels.some(cl => label.Name.toLowerCase().includes(cl.toLowerCase()))) {
      detectedClothing.push({
        type: label.Name,
        confidence: label.Confidence
      });
    }

    if (fabricLabels.some(fl => label.Name.toLowerCase().includes(fl.toLowerCase()))) {
      detectedFabrics.push({
        type: label.Name,
        confidence: label.Confidence
      });
    }

    if (stainLabels.some(sl => label.Name.toLowerCase().includes(sl.toLowerCase()))) {
      detectedStains.push({
        type: label.Name,
        confidence: label.Confidence
      });
    }
  });

  // Process detected text (brand labels, care instructions)
  const detectedText = textResult.TextDetections
    .filter(text => text.Type === 'LINE' && text.Confidence > 80)
    .map(text => ({
      text: text.DetectedText,
      confidence: text.Confidence
    }));

  // Check for inappropriate content
  const hasInappropriateContent = moderationResult.ModerationLabels.length > 0;

  // Determine garment type
  let identifiedGarment = expectedGarment || 'prenda';
  if (detectedClothing.length > 0) {
    const highestConfidence = detectedClothing.reduce((prev, current) => 
      (prev.confidence > current.confidence) ? prev : current
    );
    identifiedGarment = mapRekognitionToSpanish(highestConfidence.type);
  }

  // Determine fabric type
  let identifiedFabric = 'mixto';
  if (detectedFabrics.length > 0) {
    const highestConfidence = detectedFabrics.reduce((prev, current) => 
      (prev.confidence > current.confidence) ? prev : current
    );
    identifiedFabric = mapFabricToSpanish(identifiedFabric.type);
  }

  // Calculate estimated price based on analysis
  const basePrice = calculateBasePrice(identifiedGarment);
  const fabricMultiplier = getFabricMultiplier(identifiedFabric);
  const stainMultiplier = detectedStains.length > 0 ? 1.5 : 1.0;
  const estimatedPrice = (basePrice * fabricMultiplier * stainMultiplier).toFixed(2);

  // Generate care recommendations
  const recommendations = generateCareRecommendations(
    identifiedGarment, 
    identifiedFabric, 
    detectedStains
  );

  return {
    garment_detected: identifiedGarment,
    fabric_type: identifiedFabric,
    stains_detected: {
      found: detectedStains.length > 0,
      types: detectedStains.map(s => s.type),
      severity: detectedStains.length > 2 ? 'severo' : detectedStains.length > 0 ? 'moderado' : 'ninguno',
      confidence: detectedStains.length > 0 ? Math.max(...detectedStains.map(s => s.confidence)) : 0
    },
    estimated_price: parseFloat(estimatedPrice),
    confidence_score: calculateOverallConfidence(detectedClothing, detectedFabrics),
    recommendations: recommendations,
    detected_text: detectedText,
    inappropriate_content: hasInappropriateContent,
    rekognition_analysis: {
      clothing_items: detectedClothing,
      fabric_materials: detectedFabrics,
      potential_stains: detectedStains,
      all_labels: allLabels.slice(0, 10) // Top 10 labels
    },
    analysis_timestamp: new Date().toISOString(),
    ai_version: 'AWS Rekognition v2024'
  };
}

function mapRekognitionToSpanish(englishTerm) {
  const mapping = {
    'Clothing': 'prenda',
    'Shirt': 'camisa',
    'T-Shirt': 'camiseta',
    'Dress': 'vestido',
    'Pants': 'pantalón',
    'Jeans': 'jeans',
    'Jacket': 'chaqueta',
    'Coat': 'abrigo',
    'Sweater': 'suéter',
    'Blouse': 'blusa',
    'Skirt': 'falda',
    'Shorts': 'shorts',
    'Suit': 'traje'
  };
  return mapping[englishTerm] || englishTerm.toLowerCase();
}

function mapFabricToSpanish(englishFabric) {
  const mapping = {
    'Cotton': 'algodón',
    'Silk': 'seda',
    'Wool': 'lana',
    'Leather': 'cuero',
    'Denim': 'mezclilla',
    'Linen': 'lino',
    'Polyester': 'poliéster'
  };
  return mapping[englishFabric] || 'mixto';
}

function calculateBasePrice(garment) {
  const prices = {
    'camisa': 8.00,
    'camiseta': 6.00,
    'vestido': 12.00,
    'pantalón': 10.00,
    'jeans': 10.00,
    'chaqueta': 15.00,
    'abrigo': 20.00,
    'suéter': 12.00,
    'blusa': 8.00,
    'falda': 8.00,
    'traje': 25.00
  };
  return prices[garment] || 8.00;
}

function getFabricMultiplier(fabric) {
  const multipliers = {
    'seda': 1.8,
    'lana': 1.5,
    'cuero': 2.0,
    'lino': 1.3,
    'algodón': 1.0,
    'poliéster': 0.9,
    'mezclilla': 1.1
  };
  return multipliers[fabric] || 1.0;
}

function generateCareRecommendations(garment, fabric, stains) {
  const recommendations = [];

  // Fabric-specific care
  if (fabric === 'seda') {
    recommendations.push({
      type: 'care',
      message: 'Lavado delicado en frío requerido para seda',
      priority: 'high'
    });
  } else if (fabric === 'lana') {
    recommendations.push({
      type: 'care',
      message: 'Lavado especial para lana, secado plano',
      priority: 'high'
    });
  } else if (fabric === 'cuero') {
    recommendations.push({
      type: 'care',
      message: 'Limpieza especializada para cuero',
      priority: 'high'
    });
  }

  // Stain-specific treatment
  if (stains.length > 0) {
    recommendations.push({
      type: 'stain',
      message: `Tratamiento especial para manchas detectadas`,
      priority: 'medium'
    });
  }

  // Garment-specific care
  if (garment === 'traje') {
    recommendations.push({
      type: 'care',
      message: 'Limpieza en seco recomendada',
      priority: 'high'
    });
  }

  return recommendations;
}

function calculateOverallConfidence(clothing, fabrics) {
  const clothingConfidence = clothing.length > 0 ? 
    clothing.reduce((sum, item) => sum + item.confidence, 0) / clothing.length : 0;
  const fabricConfidence = fabrics.length > 0 ? 
    fabrics.reduce((sum, item) => sum + item.confidence, 0) / fabrics.length : 0;
  
  return ((clothingConfidence + fabricConfidence) / 2).toFixed(2);
}
