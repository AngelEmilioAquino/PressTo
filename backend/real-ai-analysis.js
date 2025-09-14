const { RekognitionClient, DetectLabelsCommand, DetectTextCommand, DetectModerationLabelsCommand } = require('@aws-sdk/client-rekognition');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const rekognition = new RekognitionClient({ region: 'us-east-1' });
const s3 = new S3Client({ region: 'us-east-1' });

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
    const { photo_base64, garment_type, order_id } = JSON.parse(event.body);
    
    // Upload photo to S3
    const photoKey = `orders/${order_id}/photos/${Date.now()}.jpg`;
    const photoBuffer = Buffer.from(photo_base64, 'base64');
    
    await s3.send(new PutObjectCommand({
      Bucket: process.env.PHOTO_BUCKET,
      Key: photoKey,
      Body: photoBuffer,
      ContentType: 'image/jpeg'
    }));

    // Analyze with Rekognition
    const analysis = await analyzePhotoWithRekognition(photoBuffer, garment_type);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        photo_url: `https://${process.env.PHOTO_BUCKET}.s3.amazonaws.com/${photoKey}`,
        analysis: analysis,
        recommendations: generateRecommendations(analysis),
        estimated_price: calculatePrice(analysis, garment_type)
      })
    };
  } catch (error) {
    console.error('Real AI Analysis error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'AI Analysis failed' }) };
  }
};

async function analyzePhotoWithRekognition(photoBuffer, garmentType) {
  try {
    // Detect objects and labels
    const labelsCommand = new DetectLabelsCommand({
      Image: { Bytes: photoBuffer },
      MaxLabels: 20,
      MinConfidence: 70
    });
    const labelsResponse = await rekognition.send(labelsCommand);

    // Detect text (for care labels)
    const textCommand = new DetectTextCommand({
      Image: { Bytes: photoBuffer }
    });
    const textResponse = await rekognition.send(textCommand);

    // Detect moderation labels (stains, damage)
    const moderationCommand = new DetectModerationLabelsCommand({
      Image: { Bytes: photoBuffer },
      MinConfidence: 60
    });
    const moderationResponse = await rekognition.send(moderationCommand);

    // Process results
    const labels = labelsResponse.Labels || [];
    const textDetections = textResponse.TextDetections || [];
    const moderationLabels = moderationResponse.ModerationLabels || [];

    // Analyze clothing items
    const clothingLabels = labels.filter(label => 
      ['Clothing', 'Apparel', 'Shirt', 'Pants', 'Dress', 'Jacket', 'Blouse'].includes(label.Name)
    );

    // Detect fabric and colors
    const fabricAnalysis = analyzeFabricFromLabels(labels);
    const colorAnalysis = analyzeColorsFromLabels(labels);
    
    // Detect stains and damage
    const stainAnalysis = detectStainsFromLabels(labels, moderationLabels);
    const damageAnalysis = detectDamageFromLabels(labels, moderationLabels);

    // Extract care instructions from text
    const careInstructions = extractCareInstructions(textDetections);

    return {
      garment_detected: detectGarmentType(clothingLabels, garmentType),
      fabric_analysis: fabricAnalysis,
      color_analysis: colorAnalysis,
      stains_detected: stainAnalysis,
      damage_assessment: damageAnalysis,
      care_instructions: careInstructions,
      confidence_score: calculateOverallConfidence(labelsResponse, textResponse),
      rekognition_labels: labels.map(l => ({ name: l.Name, confidence: l.Confidence })),
      text_detected: textDetections.map(t => t.DetectedText).filter(Boolean)
    };
  } catch (error) {
    console.error('Rekognition analysis error:', error);
    throw error;
  }
}

function detectGarmentType(clothingLabels, providedType) {
  if (clothingLabels.length === 0) return providedType || 'prenda';
  
  const detectedType = clothingLabels[0].Name.toLowerCase();
  const typeMapping = {
    'shirt': 'camisa',
    'pants': 'pantalon',
    'dress': 'vestido',
    'jacket': 'chaqueta',
    'blouse': 'blusa'
  };
  
  return typeMapping[detectedType] || providedType || 'prenda';
}

function analyzeFabricFromLabels(labels) {
  const fabricKeywords = {
    'cotton': ['Cotton', 'Soft', 'Natural'],
    'polyester': ['Synthetic', 'Smooth'],
    'silk': ['Silk', 'Shiny', 'Glossy'],
    'wool': ['Wool', 'Fuzzy', 'Warm'],
    'denim': ['Denim', 'Jeans', 'Blue']
  };

  for (const [fabric, keywords] of Object.entries(fabricKeywords)) {
    if (keywords.some(keyword => labels.some(label => label.Name.includes(keyword)))) {
      return fabric;
    }
  }
  
  return 'mixed';
}

function analyzeColorsFromLabels(labels) {
  const colorLabels = labels.filter(label => 
    ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 'Pink', 'Purple', 'Orange', 'Brown'].includes(label.Name)
  );
  
  const dominantColor = colorLabels.length > 0 ? colorLabels[0].Name.toLowerCase() : 'unknown';
  
  return {
    dominant_color: dominantColor,
    detected_colors: colorLabels.map(c => c.Name.toLowerCase()),
    color_confidence: colorLabels.length > 0 ? colorLabels[0].Confidence : 0
  };
}

function detectStainsFromLabels(labels, moderationLabels) {
  const stainKeywords = ['Stain', 'Dirt', 'Spot', 'Mark', 'Discoloration'];
  const stainLabels = labels.filter(label => 
    stainKeywords.some(keyword => label.Name.includes(keyword))
  );

  const hasStains = stainLabels.length > 0 || moderationLabels.some(m => m.Name.includes('Stain'));
  
  if (!hasStains) return { found: false };

  return {
    found: true,
    types: stainLabels.map(s => s.Name.toLowerCase()),
    confidence: stainLabels.length > 0 ? stainLabels[0].Confidence : 0,
    severity: stainLabels.length > 2 ? 'severo' : stainLabels.length > 1 ? 'moderado' : 'leve'
  };
}

function detectDamageFromLabels(labels, moderationLabels) {
  const damageKeywords = ['Torn', 'Ripped', 'Damaged', 'Worn', 'Hole'];
  const damageLabels = labels.filter(label => 
    damageKeywords.some(keyword => label.Name.includes(keyword))
  );

  const hasDamage = damageLabels.length > 0;
  
  if (!hasDamage) return { found: false };

  return {
    found: true,
    types: damageLabels.map(d => d.Name.toLowerCase()),
    confidence: damageLabels[0].Confidence,
    severity: damageLabels.length > 1 ? 'severo' : 'moderado',
    repairable: damageLabels[0].Confidence < 80
  };
}

function extractCareInstructions(textDetections) {
  const careKeywords = ['wash', 'dry', 'iron', 'bleach', '30°', '40°', '60°'];
  const careTexts = textDetections
    .filter(t => t.Type === 'LINE')
    .map(t => t.DetectedText)
    .filter(text => careKeywords.some(keyword => text.toLowerCase().includes(keyword)));

  return {
    detected_instructions: careTexts,
    wash_temperature: extractTemperature(careTexts),
    special_care: careTexts.length > 0
  };
}

function extractTemperature(texts) {
  for (const text of texts) {
    const tempMatch = text.match(/(\d+)°/);
    if (tempMatch) {
      return parseInt(tempMatch[1]);
    }
  }
  return 40; // Default
}

function calculateOverallConfidence(labelsResponse, textResponse) {
  const labelConfidences = labelsResponse.Labels?.map(l => l.Confidence) || [];
  const avgLabelConfidence = labelConfidences.length > 0 ? 
    labelConfidences.reduce((a, b) => a + b, 0) / labelConfidences.length : 0;
  
  return Math.round(avgLabelConfidence) / 100;
}

function generateRecommendations(analysis) {
  const recommendations = [];
  
  if (analysis.stains_detected.found) {
    recommendations.push({
      type: 'stain_treatment',
      message: `Manchas detectadas con ${analysis.stains_detected.confidence}% confianza. Pre-tratamiento recomendado.`,
      priority: 'high'
    });
  }
  
  if (analysis.damage_assessment.found) {
    recommendations.push({
      type: 'damage_repair',
      message: `Daño detectado: ${analysis.damage_assessment.types.join(', ')}. ${analysis.damage_assessment.repairable ? 'Reparación posible.' : 'Daño severo.'}`,
      priority: analysis.damage_assessment.repairable ? 'medium' : 'high'
    });
  }
  
  if (analysis.fabric_analysis === 'silk' || analysis.fabric_analysis === 'wool') {
    recommendations.push({
      type: 'special_care',
      message: `Tela ${analysis.fabric_analysis} detectada. Requiere cuidado especial.`,
      priority: 'medium'
    });
  }
  
  return recommendations;
}

function calculatePrice(analysis, garmentType) {
  let basePrice = 5.00;
  
  // Adjust by garment type
  const priceMultipliers = {
    'camisa': 1.0,
    'pantalon': 1.2,
    'vestido': 1.5,
    'chaqueta': 2.0,
    'blusa': 1.0
  };
  
  basePrice *= priceMultipliers[garmentType] || 1.0;
  
  // Adjust by stains
  if (analysis.stains_detected.found) {
    const stainMultiplier = {
      'leve': 1.2,
      'moderado': 1.5,
      'severo': 2.0
    };
    basePrice *= stainMultiplier[analysis.stains_detected.severity] || 1.2;
  }
  
  // Adjust by fabric
  const fabricMultipliers = {
    'silk': 2.0,
    'wool': 1.8,
    'cotton': 1.0,
    'polyester': 0.9,
    'denim': 1.3
  };
  
  basePrice *= fabricMultipliers[analysis.fabric_analysis] || 1.0;
  
  // Adjust by damage
  if (analysis.damage_assessment.found) {
    basePrice *= analysis.damage_assessment.repairable ? 1.5 : 1.2;
  }
  
  return Math.round(basePrice * 100) / 100;
}
