export const CLARIFAI_API_KEY = '1d90b018110041259c038f2ec641b305';
export const APPAREL_MODEL_ID = 'e0be3b9d6a454f0493ac3a30784001ff';

// Función para calcular el precio basado en el tipo de prenda
const calculatePrice = (garmentType) => {
  switch (garmentType.toLowerCase()) {
    case 'shirt':
      return 25; // Precio estimado para una camisa
    case 'pants':
      return 40; // Precio estimado para pantalones
    case 'dress':
      return 50; // Precio estimado para un vestido
    case 'jacket':
      return 60; // Precio estimado para una chaqueta
    default:
      return 30; // Precio estimado por defecto
  }
};

export const analyzePhoto = async (base64) => {
  try {
    const cleanBase64 = base64.replace(/\s/g, '');

    const response = await fetch(
      `https://api.clarifai.com/v2/models/${APPAREL_MODEL_ID}/outputs`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Key ${CLARIFAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: [
            {
              data: {
                image: { base64: cleanBase64 }
              }
            }
          ]
        }),
      }
    );

    const data = await response.json();

    if (!data.outputs || !data.outputs[0].data.concepts) {
      throw new Error('No se detectaron conceptos en la imagen.');
    }

    const concepts = data.outputs[0].data.concepts;

    // Obtener solo el concepto con mayor confianza
    const bestConcept = concepts.reduce((prev, current) => {
      return (prev.value > current.value) ? prev : current;
    });

    return {
      name: bestConcept.name,
      confidence: (bestConcept.value * 100).toFixed(1),
      price: calculatePrice(bestConcept.name) // Asignar precio basado en el tipo de prenda
    };

  } catch (error) {
    console.error('Error Clarifai:', error.message);
    throw new Error('Error al analizar la imagen: ' + error.message);
  }
};

