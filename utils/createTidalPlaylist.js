const tidalApi = require('./tidalApi');

const { config } = require('../globals');

function createTidalPlaylist(name, description = '') {
    const urlSearchParams = new URLSearchParams({
        countryCode: config.tidal.countryCode
    });
    return tidalApi(`/playlists?${urlSearchParams.toString()}`, {
        body: {
            data: {
                attributes: {
                    accessType: 'PUBLIC',
                    description,
                    name
                },
                type: 'playlists'
            }
        }
    }).then(playlist => playlist.data);
}

module.exports = createTidalPlaylist;