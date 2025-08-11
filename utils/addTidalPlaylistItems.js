const tidalApi = require('./tidalApi');

const { config } = require('../globals');

function addTidalPlaylistItems(id, items) {
    const urlSearchParams = new URLSearchParams({
        countryCode: config.tidal.countryCode
    });
    return (async function addItems(offset = 0) {
        await tidalApi(`/playlists/${id}/relationships/items?${urlSearchParams.toString()}`, {
            body: {
                data: items.slice(offset, offset + 20),
            }
        });
        if (items.length > offset + 20) return addItems(offset + 20);
    })();
}

module.exports = addTidalPlaylistItems;