// RNF-01: TLS 1.3 à frente da web e da API, como faria o proxy de um alojamento.
import { readFileSync } from 'node:fs';
import net from 'node:net';
import tls from 'node:tls';

const options = {
  cert: readFileSync('.certs/cert.pem'),
  key: readFileSync('.certs/key.pem'),
  minVersion: 'TLSv1.3',
};

for (const [httpsPort, httpPort] of [[3443, 3000], [4443, 4000]]) {
  tls.createServer(options, (client) => {
    const server = net.connect(httpPort, '127.0.0.1');
    client.pipe(server).pipe(client);
    client.on('error', () => server.destroy());
    server.on('error', () => client.destroy());
  }).listen(httpsPort, '127.0.0.1', () => console.log(`https://127.0.0.1:${httpsPort} -> ${httpPort}`));
}
