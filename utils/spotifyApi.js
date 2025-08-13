const { secrets } = require('../globals');

function spotifyApi(path, options = { }) {
    const headers = {
        Authorization: `${secrets.spotify.tokenType} ${secrets.spotify.accessToken}`
    };
    if (options.body) headers['Content-Type'] = 'application/json';
    return fetch(`https://api.spotify.com/v1${path}`, {
        method: options.body ? 'POST' : 'GET',
        headers,
        body: options.body ? JSON.stringify(body) : undefined
    }).then(async res => {
        if (res.status === 429) {
            await setTimeout(1000);
            return tidalApi(path, options);
        }
        const json = await res.json().catch(err => { });
        if (res.status < 200 || res.status > 299) throw new Error(`Got status ${res.status}`);
        return json;
    });
}

module.exports = spotifyApi;