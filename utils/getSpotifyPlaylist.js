const spotifyApi = require('./spotifyApi');

function getSpotifyPlaylist(id) {
    return spotifyApi(`/playlists/${id}`).then(playlist => {
        playlist.tracks.getAllItems = async () => {
            const allItems = playlist.tracks.items;
            if (playlist.tracks.limit >= playlist.tracks.total) return allItems;
            await (function getItems(offset = 0, limit = 50) {
                return spotifyApi(`/playlists/${id}/tracks?offset=${offset}&limit=${limit}`).then(items => {
                    allItems.push(...items.items);
                    if (items.total >= items.offset + items.limit) return getItems(items.offset + items.limit);
                });
            })(playlist.tracks.limit);
            return allItems;
        }
        return playlist;
    });
}

module.exports = getSpotifyPlaylist;