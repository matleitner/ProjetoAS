## Narrative (UC-03 Monitorizar dados do animal)

- **Ator principal:** Médico veterinário autenticado.
- **Objetivo:** Consultar telemetria em tempo real de um animal internado com dispositivo IoT ativo e ser alertado quando parâmetros vitais saem dos limites configurados.
- **Pré-condições:** Médico autenticado; animal existe e está internado com dispositivo IoT ativo; associação/permissão clínica válida; limites de alerta configurados (UC-08) ou valores por defeito do sistema.
- **Pós-condições (sucesso):** Leituras apresentadas com timestamp; anomalias detetadas geram/atualizam alerta ativo e registo de evento.
- **Fluxo básico (S1/CT-03.1):** 1) Médico seleciona animal internado. 2) Sistema obtém leituras IoT recentes/janela. 3) Sistema apresenta temperatura, FC, FR e timestamp de cada leitura.
- **Fluxo alternativo/exceção (S2/CT-03.2):** A1) Leitura recebida fora dos limites configurados → sistema destaca alerta visual prioritário, disponibiliza estado/anomalia e regista evento. E1) Sem token/role inválida → 401/403. E2) Animal sem internamento ativo ou IoT inativo → 404.
- **Regras de negócio:** BR-03 (telemetria com timestamp; acesso clínico autorizado), BR-04 (anomalia gera alerta prioritário e registo). RNF-02.

## MODIFIED Requirements

### Requirement: UC-03 Alerta anómalo
O sistema SHALL detetar parâmetros vitais fora dos intervalos de normalidade configurados e SHALL destacar um alerta visual prioritário no dashboard clínico, disponibilizando o estado de anomalia e os alertas ativos do animal e registando o evento anómalo no processo (BR-03, BR-04). Os limites de normalidade SHALL ser obtidos da configuração de limites de alerta clínico (UC-08) para o parâmetro/animal aplicável; na ausência de configuração específica, o sistema SHALL aplicar os valores por defeito definidos para o parâmetro (ex.: temperatura máxima 39.0°C).

#### Scenario: CT-03.2 Disparo de alerta visual prioritário por parâmetro anómalo
- **WHEN** um veterinário autenticado consulta o estado de alertas de um animal internado com dispositivo IoT ativo (dado que o sensor IoT enviou uma leitura anómala, ex.: febre, fora dos limites de normalidade configurados)
- **THEN** o sistema destaca um alerta visual prioritário no dashboard clínico, disponibiliza o estado de anomalia e o alerta ativo do animal com a respetiva data e hora de recolha, e regista o evento anómalo no processo antes de prosseguir (BR-03, BR-04, RNF-02)
