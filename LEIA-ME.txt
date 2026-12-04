SAD - Trabalho prático da U2 - Interface do SGF
Equipe: Isaac & Isaque
Integrantes: Isaac Nascimento e Isaque Correia (sexta, primeiro horário)
Prof. Rafael Bispo - UCSAL 2026.2

ARQUIVOS
index.html, style.css, app.js  página da interface (HTML, CSS e JS puros)
data.js                         cópia das 19 linhas da aba "base tratada"; é daqui que a página lê
BASE_COMUM_SAD.xlsx             planilha original da turma, sem alteração
base_sgf_copia.csv              a mesma cópia em CSV UTF-8, só para conferência
conferencia_knn.py              script em Python (scikit-learn) usado para conferir o KNN do JS
evidencia_valida.png            consulta válida (linha 6, prevista A, classe real A)
evidencia_erro.png              entrada inválida (QTD vazia e VLR_UNIT = "abc")

ORIGEM DE CADA INDICADOR
Todos vêm de BASE_COMUM_SAD.xlsx, aba "base tratada", linhas 2 a 20 (19 itens):
mediana e média de VLR_UNIT (coluna E), desvio-padrão amostral e CV de VLR_UNIT,
Pearson entre QTD (coluna D) e VLR_UNIT. São calculados na hora pelo app.js.
A página compara três valores com a planilha: E25 (mediana da parcela, R$ 1.212,96),
H11 (77,56%) e H16 (93,49%). Os três batem.

COMO ABRIR
Extraia o ZIP e abra index.html com dois cliques (Chrome, Edge ou Firefox).
Não precisa de internet nem de instalar nada.

SEQUÊNCIA PARA TESTAR
1. Veja a seção 1: mediana R$ 292,37, desvio-padrão R$ 837,19 (CV 149,1%), r = -0,310.
2. Na seção 2, escolha "Linha 6 - COLETA DE AMOSTRA COM ANÁLISE GÁS-CROMATOGRÁFICA"
   e clique em Consultar. Resultado: QTD 4, VLR_UNIT R$ 708,44, k = 3, classe A,
   três vizinhos A (linhas 7, 10 e 2), e a classe da planilha também é A.
3. Clique em Limpar, deixe QTD vazio, digite abc em VLR_UNIT e clique em Consultar.
   Aparece a caixa vermelha "Entrada inválida" e os dois campos ficam marcados.
   Os botões no fim da página (seção 4) fazem esses dois testes de uma vez.
4. Na seção 4, confira que as 6 previsões do teste são iguais no JS e no Python.

COMO O KNN FOI FEITO
Mesmo procedimento do Relatório Técnico V1: X = QTD e VLR_UNIT, y = CLASSE_ABC,
StandardScaler ajustado só no treino, k = 3, distância euclidiana, divisão 70/30 com
random_state = 42 e estratificação pela classe (13 itens de treino, 6 de teste).
Classe, valor total, % individual e % acumulado ficaram fora de X porque a classe é
calculada a partir deles (vazamento).

LIMITAÇÕES
- O relatório V1 usou uma base de 30 itens que não está nesta entrega. Aqui o KNN foi
  recalculado na BASE_COMUM_SAD (19 itens), então a acurácia (0,667 no teste) não é
  comparável com a do relatório. A conferência foi feita contra o scikit-learn.
- 19 itens e só 6 no teste: um erro muda a acurácia em 0,167. A classe B foi a que
  mais errou (recall 0 no teste).
- A previsão não é uma curva ABC nova. A classe real depende do valor total e do
  orçamento inteiro, e não leva em conta a criticidade do serviço.
- As descrições da planilha vieram com acentos quebrados; em data.js e no CSV só os
  acentos foram corrigidos. Números e classes são os da planilha.
- Empates de votos seguem o scikit-learn (fica a primeira classe em ordem alfabética).
