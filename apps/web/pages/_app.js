import Head from 'next/head';
import '../styles/globals.css';
import Layout from '../components/Layout';

export default function App({ Component, pageProps }) {
  return (
    <Layout>
      <Head>
        <title>MIAU — Monitorize Internal Animals Unit</title>
        <meta name="description" content="Plataforma MIAU de monitorização de animais internados: consultas, internamento, telemetria e validação de seguros." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="icon" type="image/png" href="/favicon.png" />
      </Head>
      <Component {...pageProps} />
    </Layout>
  );
}
