const platforms = {
    spotify: 'https://accounts.spotify.com/api/token',
    tidal: 'https://auth.tidal.com/v1/oauth2/token'
}

function getToken(platform, options = { }) {
    const {
        grantType,
        refreshToken,
        clientId,
        code,
        redirectUrl,
        codeVerifier
    } = options;

    return fetch(platforms[platform], {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
            grant_type: grantType,
            code,
            redirect_uri: redirectUrl,
            client_id: clientId,
            code_verifier: codeVerifier,
            refresh_token: refreshToken,
        }),
    }).then(async res => {
        const json = await res.json();
        
        if (res.status !== 200) throw new Error(`Got status ${res.status}: ${JSON.stringify(json, null, 4)}`);

        return {
            accessToken: json.access_token,
            tokenType: json.token_type,
            scopes: json.scope.split(' '),
            expiryDate: Date.now() + (json.expires_in * 1000),
            refreshToken: json.refresh_token || refreshToken
        }
    });
}

module.exports = getToken;