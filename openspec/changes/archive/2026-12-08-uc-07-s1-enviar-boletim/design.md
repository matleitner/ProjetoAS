# Design: uc-07-s1-enviar-boletim

## Context

See proposal.md - Why. UC-04 fornece internamento/estado/evolução; UC-03 fornece telemetria. Envio ao tutor usa canal de notificação (integração).

## Goals / Non-Goals

**Goals:** Definir contrato para gerar/enviar boletim diário; incluir estado, evolução, parâmetros do dia.
**Non-Goals:** Não implementar; não cobrir edição de boletim.

## Decisions

- D1: `POST /api/v1/animais/{id}/internamento/boletins` cria e tenta enviar boletim (201).
- D2: Body opcional (data do boletim, notas); sistema compila dados de UC-03/UC-04.
- D3: Resposta inclui `boletimId`, `status` (ENVIADO), `data`, resumo.
- D4: Integração de notificação via adaptador (email/SMS), simulador em testes.

### Módulos E5 e endpoints
- Apresentação (Next.js): ação "Enviar boletim".
- API REST (Node.js): módulo `boletim-internamento`.
- Domínio/Serviços: composição do boletim.
- Persistência (MySQL na UE): boletins e estado de envio.
- Integrações/Adaptadores: notificação ao tutor (simulador).

Endpoint: `POST /api/v1/animais/{id}/internamento/boletins` (201/400/401/403/404/409/500).

ADRs: ADR-001, ADR-003. Sem desvio.

## Risks / Trade-offs
- [Risco] Falha de envio externo. → Mitigação: UC-07.S2 (pendente/reenviável).

## Migration Plan
Não aplicável.
