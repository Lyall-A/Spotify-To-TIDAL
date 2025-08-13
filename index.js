const fs = require('fs');
const http = require('http');

const PKCE = require('./utils/PKCE');
const getToken = require('./utils/getToken');
const getSpotifyPlaylist = require('./utils/getSpotifyPlaylist');
const getTidalSearch = require('./utils/getTidalSearch');
const getTidalTrack = require('./utils/getTidalTrack');
const createTidalPlaylist = require('./utils/createTidalPlaylist');
const addTidalPlaylistItems = require('./utils/addTidalPlaylistItems');

const { config, secrets } = require('./globals');

const spotifyPlaylistId = process.argv[2];
let tidalPlaylistId = process.argv[3];

if (!spotifyPlaylistId) return console.log('No Spotify playlist ID specified');

(async () => {
    console.log('Authorizing Spotify...');
    await authorize('spotify');
    console.log('Authorized Spotify!');

    console.log('Authorizing TIDAL...');
    await authorize('tidal');
    console.log('Authorized TIDAL!');

    console.log(`Getting Spotify playlist ID ${spotifyPlaylistId}...`);
    const spotifyPlaylist = await getSpotifyPlaylist(spotifyPlaylistId);

    fs.writeFileSync(config.secretsPath, JSON.stringify(secrets, null, 4));
    
    // const spotifyPlaylistItems = spotifyPlaylist.tracks.items;
    console.log(`Getting ${spotifyPlaylist.tracks.total} tracks from ${spotifyPlaylist.name}...`);
    const spotifyPlaylistItems = await spotifyPlaylist.tracks.getAllItems();

    const tidalTracks = [];

    for (const item of spotifyPlaylistItems) {
        const logPrefix = `${item.track.name} - ${item.track.artists[0].name}:`;

        if (item.track.type !== 'track') {
            logFailure('Not a track!');
            continue;
        }

        const tidalSearchResult = await getTidalSearch(`${item.track.name} ${item.track.artists[0].name}`).then(i => i.filter(i => i.type === 'tracks')?.[0]);
        if (!tidalSearchResult) {
            logFailure('Not found on TIDAL!');
            continue;
        }

        const tidalTrack = await getTidalTrack(tidalSearchResult.id);
        if (!config.allowUserUploads && tidalTrack.track.attributes.createdAt) {
            logFailure('Track is a user upload!');
            continue;
        }
        if (config.matchExactTitle && tidalTrack.track.attributes.title.toLowerCase() !== item.track.name.toLowerCase()) {
            logFailure('Track doesn\'t match title!');
            continue;
        }
        if (config.matchExactAlbum && tidalTrack.album.attributes.title.toLowerCase() !== item.track.album.name.toLowerCase()) {
            logFailure('Track doesn\'t match album title!');
            continue;
        }
        if (config.matchExactArtist && tidalTrack.artist.attributes.name.toLowerCase() !== item.track.artists[0].name.toLowerCase()) {
            logFailure('Track doesn\'t match artist name!');
            continue;
        }
        tidalTracks.push(tidalTrack);
        logSuccess(`Found ${tidalTrack.track.attributes.title} - ${tidalTrack.artist.attributes.name}`);

        function logFailure(msg) {
            console.log(logPrefix, `\x1b[41m${msg}\x1b[0m`);
        }

        function logSuccess(msg) {
            console.log(logPrefix, `\x1b[42m${msg}\x1b[0m`);
        }
    }

    if (!tidalPlaylistId) {
        console.log('Creating TIDAL playlist...');
        const tidalPlaylist = await createTidalPlaylist(spotifyPlaylist.name, spotifyPlaylist.description);
        tidalPlaylistId = tidalPlaylist.id;
    }

    console.log('Adding tracks to TIDAL playlist...');
    await addTidalPlaylistItems(tidalPlaylistId, tidalTracks.map(i => ({ id: i.track.id, type: i.track.type })));
})();

function authorize(platform) {
    return new Promise(async (resolve, reject) => {
        const { clientId } = config[platform];
        const redirectUrl = `http://${config.serverHostname}:${config.serverPort}/${platform}/callback`;
        const platformUrl = platform === 'spotify' ? 'https://accounts.spotify.com/authorize' : 'https://login.tidal.com/authorize';

        if (secrets[platform]) {
            // Already have token
            if (Date.now() >= secrets[platform].expiryDate && secrets[platform].refreshToken) {
                await getToken(platform, {
                    grantType: 'refresh_token',
                    refreshToken: secrets[platform].refreshToken,
                    clientId
                }).then(token => {
                    secrets[platform] = token;

                    resolve(secrets[platform]);
                }).catch(err => {
                    console.log('Failed to refresh token!');
                    // console.log(err);
                });
            }

            if (secrets[platform].expiryDate > Date.now()) {
                return resolve();
            }
        }

        const codeVerifier = PKCE.generateCodeVerifier();
        const codeChallenge = PKCE.generateCodeChallenge(codeVerifier);

        const server = http.createServer((req, res) => {
            const path = req.url.split('?')[0];
            const query = Object.fromEntries(new URLSearchParams(req.url.split('?')[1]));

            if (path === `/${platform}/callback`) {
                if (!query.code) {
                    return res.writeHead(400, { 'content-type': 'text/plain' }).end(`Didn't get code! Maybe try again? Error: ${query.error ?? 'none'}`);
                }

                getToken(platform, {
                    grantType: 'authorization_code',
                    code: query.code,
                    clientId,
                    redirectUrl,
                    codeVerifier
                }).then(token => {
                    res.writeHead(200, { 'content-type': 'text/html' }).end('<script>window.close()</script>Authorized! You may now close this window.');
                    server.close();

                    secrets[platform] = token;

                    resolve(secrets[platform]);
                }).catch(err => {
                    res.writeHead(400, { 'content-type': 'text/plain' }).end('Failed to get token');
                });
            } else {
                const urlSearchParams = new URLSearchParams({
                    client_id: clientId,
                    response_type: 'code',
                    redirect_uri: redirectUrl,
                    scope: config[platform].scopes.join(' '),
                    code_challenge_method: 'S256',
                    code_challenge: codeChallenge
                });
                res.writeHead(302, { location: `${platformUrl}?${urlSearchParams.toString()}` }).end();
            }
        });

        server.listen(config.serverPort, config.serverHostname, () => {
            console.log(`Please visit http://${config.serverHostname}:${config.serverPort}/${platform}/ to authorize`);
        });
    });
}