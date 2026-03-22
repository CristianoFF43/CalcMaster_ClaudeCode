# Session Memory

Este diretório guarda o contexto operacional entre sessões.

Objetivo:
- Evitar perda de contexto no retorno.
- Registrar o que foi concluído, o que ficou pendente e o próximo passo exato.

Arquivos:
- `LAST_SESSION.md`: estado mais recente do projeto ao fim da sessão.

Como usar no fim de cada sessão:
1. Atualize `LAST_SESSION.md` com "Feito hoje", "Pendências" e "Próximo passo".
2. Não coloque segredos (tokens, chaves, senhas).
