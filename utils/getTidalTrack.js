const tidalApi = require('./tidalApi');

const { config } = require('../globals');

function getTidalTrack(id) {
    const urlSearchParams = new URLSearchParams({
        include: 'albums,artists',
        countryCode: config.tidal.countryCode,
    });
    return tidalApi(`/tracks/${id}?${urlSearchParams.toString()}`).then(track => ({
        track: track.data,
        artist: track.included.find(i => i.type === 'artists'),
        album: track.included.find(i => i.type === 'albums'),
    }));
}

module.exports = getTidalTrack;