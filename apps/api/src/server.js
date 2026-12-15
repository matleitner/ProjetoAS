import http from 'node:http';
import { config } from './config.js';
import { sendError } from './http.js';
import { corsHeaders, handleAnimaisRoutes } from './modules/animais/routes.js';
import { handleConsultasRoutes } from './modules/consultas/routes.js';
import { handleMonitorizacaoRoutes } from './modules/monitorizacao/routes.js';
import { handleInternamentoRoutes } from './modules/internamento/routes.js';
import { handlePassaporteClinicoRoutes } from './modules/passaporte-clinico/routes.js';
import { handleBoletimRoutes } from './modules/boletim-internamento/routes.js';
import { handleAgendaRoutes } from './modules/agenda/routes.js';
import { handleSeguroRoutes } from './modules/seguro/routes.js';
import { handleVeterinariosRoutes } from './modules/veterinarios/routes.js';
import { handleAuthRoutes } from './modules/auth/routes.js';
import { handleTutoresRoutes } from './modules/tutores/routes.js';
import { handleAdminVeterinariosRoutes } from './modules/admin-veterinarios/routes.js';
import { iniciarSimulacaoTempoReal } from './integrations/iot.js';

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const handled = await handleAuthRoutes(req, res, url)
      || await handleAdminVeterinariosRoutes(req, res, url)
      || await handleAnimaisRoutes(req, res, url.pathname)
      || await handlePassaporteClinicoRoutes(req, res, url)
      || await handleSeguroRoutes(req, res, url)
      || await handleTutoresRoutes(req, res, url)
      || await handleConsultasRoutes(req, res, url)
      || await handleMonitorizacaoRoutes(req, res, url)
      || await handleBoletimRoutes(req, res, url)
      || await handleInternamentoRoutes(req, res, url)
      || await handleAgendaRoutes(req, res, url)
      || await handleVeterinariosRoutes(req, res, url);

    if (!handled) {
      sendError(res, 404, 'Not Found', 'Endpoint não encontrado.', undefined, corsHeaders(req));
    }
  } catch (error) {
    console.error('Erro não tratado na API:', error);
    if (!res.headersSent) {
      sendError(res, 500, 'Internal Server Error', 'Erro interno do servidor.', undefined, corsHeaders(req));
    } else {
      res.end();
    }
  }
});

server.listen(config.apiPort, '127.0.0.1', () => {
  console.log(`API MIAU na porta ${config.apiPort}`);
  if (config.iotSimuladorIntervaloMs > 0) {
    iniciarSimulacaoTempoReal(config.iotSimuladorIntervaloMs);
    console.log(`Simulador IoT em tempo real: uma leitura a cada ${config.iotSimuladorIntervaloMs} ms por animal internado.`);
  }
});
