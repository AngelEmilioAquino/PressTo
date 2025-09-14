const AWS = require('aws-sdk');

const cognito = new AWS.CognitoIdentityServiceProvider();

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
    const { action, email, password, fullName, role } = JSON.parse(event.body || '{}');

    if (action === 'login') {
      return await handleLogin(email, password, headers);
    } else if (action === 'register') {
      return await handleRegister({ email, password, fullName, role }, headers);
    }

    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
  } catch (error) {
    console.error('Auth error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal server error' }) };
  }
};

async function handleLogin(email, password, headers) {
  try {
    const params = {
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: process.env.USER_POOL_CLIENT_ID,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password
      }
    };

    const result = await cognito.initiateAuth(params).promise();
    
    // Get user attributes
    const userParams = {
      AccessToken: result.AuthenticationResult.AccessToken
    };
    
    const userInfo = await cognito.getUser(userParams).promise();
    
    const user = {
      id: userInfo.UserSub,
      email: email,
      full_name: userInfo.UserAttributes.find(attr => attr.Name === 'name')?.Value || 'Usuario',
      role: userInfo.UserAttributes.find(attr => attr.Name === 'custom:role')?.Value || 'cliente',
      points: 450, // Mock data for now
      level: 'plata'
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        accessToken: result.AuthenticationResult.AccessToken,
        user: user
      })
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      statusCode: 401,
      headers,
      body: JSON.stringify({ error: 'Invalid credentials' })
    };
  }
}

async function handleRegister(userData, headers) {
  try {
    const params = {
      ClientId: process.env.USER_POOL_CLIENT_ID,
      Username: userData.email,
      Password: userData.password,
      UserAttributes: [
        { Name: 'email', Value: userData.email },
        { Name: 'name', Value: userData.fullName },
        { Name: 'custom:role', Value: userData.role || 'cliente' }
      ]
    };

    await cognito.signUp(params).promise();

    // Auto-confirm user (for demo purposes)
    const confirmParams = {
      UserPoolId: process.env.USER_POOL_ID,
      Username: userData.email
    };

    await cognito.adminConfirmSignUp(confirmParams).promise();

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({ message: 'User registered successfully' })
    };
  } catch (error) {
    console.error('Register error:', error);
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: error.message })
    };
  }
}
