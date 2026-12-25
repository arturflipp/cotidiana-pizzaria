# Cotidiana Pizzaria — arquitetura, stack e design (25/12/2026)

## Divisão da equipe (decisão do Artur)
- **SHEREX**: pesquisa, organização do projeto e das tarefas, organização das pastas, contexto geral sempre atualizado, versionamento adequado para voltar a versões anteriores.
- **Antigravity + Gemini 4 Hydrogen**: construção pesada de código/interface.
- **OpenCode** (modelos gratuitos: DeepSeek V4.1 Flash Free, Nemotron 3.5, GLM 5.3 free etc.): execução, ajustes, tarefas paralelas.
- **Qwen local**: teste comparativo nas tarefas simples, para medir onde ele empata.
- Roteador registra qualidade/tempo/custo por tarefa (aprendizado contínuo).

## Stack proposta (simples, barata, escalável)
- Front: HTML/CSS/JS puro ou framework leve, mobile-first (cliente pede pelo celular)
- Dados do cardápio: JSON estruturado (já extraído: 47 sabores, 4 faixas de preço, bordas)
- Painel editável: login simples, editar preço por faixa, item, descrição, foto, disponibilidade; salvar atualiza o site sem manutenção manual
- Pedido: botão WhatsApp com mensagem montada (sabor, borda, endereço) — funil direto, sem comissão de marketplace
- Hospedagem gratuita no início; domínio por conta da cliente
- Temas de design trocáveis com 1 clique no menu, inclusive pela cliente no painel

## Organização de pastas / contexto
```
cotidiana-pizzaria/
  contexto/        # brief, decisões, referências, este arquivo
  dados/           # cardapio.json (fonte única da verdade)
  fotos/           # originais + padronizadas com IA
  site/            # código do site e painel
  versoes/         # registros de versão e como voltar
```
- Git desde o dia 1: commit por entrega, tag por versão aprovada (v1, v2...), voltar = checkout da tag
- Contexto atualizado a cada decisão; informação superada se apaga, não se acumula

## Referências pesquisadas (25/12/2026)
- Melhores sites de restaurante resolvem em segundos: cardápio com preço, pedido em 1 clique, endereço/horário/WhatsApp (análise Menzzo de D.O.M., Mocotó, Coco Bambu, Bráz, Madero, Outback)
- Bráz Pizzaria: cardápio HTML com foto, preço e busca — referência direta de pizzaria
- Cardápio em HTML com foto e preço funciona melhor que PDF
- Plataformas de cardápio digital (Anota AI, Goomer, Cardapio.ai) cobram R$50–100/mês: nosso produto entrega site próprio + painel sem mensalidade de plataforma, argumento de venda
- Pizza meio a meio / até 4 sabores e adicionais são padrão esperado em sistema de pizzaria

## Conceitos de design (temas de 1 clique)
1. **Forno Escuro** — fundo escuro quente, vermelho/laranja, foto grande de pizza (combina com a arte atual do cardápio dela)
2. **Italiana Clássica** — verde/branco/vermelho da logo Cotidiana, tipografia elegante, fundo claro
3. **Delivery Direto** — estilo app: busca, categorias fixas no topo, botão de pedido sempre visível, foco em velocidade
Todos mobile-first, foto padronizada por sabor/categoria, preço visível sem clique, WhatsApp flutuante.

## Funcionamento geral
Cliente abre → vê promocional em destaque → navega por faixa (Promocional/Tradizionale/Speciale/Premium) → escolhe sabor + borda → pedido montado vai pro WhatsApp da pizzaria. Dona entra no painel → muda preço/foto/disponibilidade → site atualiza na hora. Artur troca tema/modelo com 1 clique para demonstrar e vender o produto para outros negócios.
