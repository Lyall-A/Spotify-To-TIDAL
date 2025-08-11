const { secrets } = require('../globals');

function spotifyApi(path, options = { }) {
    const headers = {
        Authorization: `${secrets.tidal.tokenType} ${secrets.tidal.accessToken}`
    };
    if (options.body) headers['Content-Type'] = 'application/json';
    return fetch(`https://openapi.tidal.com/v2${path}`, {
        method: options.body ? 'POST' : 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined
    }).then(async res => {
        const json = await res.json().catch(err => { });
        if (res.status < 200 || res.status > 299) throw new Error(`Got status ${res.status}`);
        return json;
    });
}

module.exports = spotifyApi;