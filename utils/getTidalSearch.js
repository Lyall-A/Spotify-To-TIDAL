const tidalApi = require('./tidalApi');

const { config } = require('../globals');

function getTidalSearch(query, type = 'topHits') {
    const urlSearchParams = new URLSearchParams({
        countryCode: config.tidal.countryCode
    });
    return tidalApi(`/searchResults/${encodeURIComponent(query)}/relationships/${type}?${urlSearchParams.toString()}`).then(searchResults => searchResults.data);
}

module.exports = getTidalSearch;