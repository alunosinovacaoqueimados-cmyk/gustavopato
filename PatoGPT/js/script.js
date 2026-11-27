(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const els = {duckMessage:$('duckMessage'),duckMood:$('duckMood'),question:$('question'),questionHint:$('questionHint'),answers:$('answers'),start:$('startButton'),next:$('nextButton'),reset:$('resetButton'),number:$('questionNumber'),total:$('questionTotal'),progressText:$('progressText'),progress:$('progressBar'),levelLabel:$('levelLabel'),scoreLabel:$('scoreLabel'),correct:$('correctCount'),wrong:$('wrongCount'),score:$('score'),best:$('bestScore'),category:$('categorySelect'),studyForm:$('studySearchForm'),studySearch:$('studySearch'),studyResults:$('studyResults'),studyPlan:$('studyPlan'),studyPractice:$('studyPractice'),tip:$('tipText'),dialog:$('infoDialog'),dialogTitle:$('dialogTitle'),dialogContent:$('dialogContent')};
  const roast=[
    'Essa resposta foi tão longe da verdade que precisou de passaporte.',
    'Eu sou de borracha e sua resposta foi mais vazia que meu peito de pato.',
    'Seu cérebro entrou em modo avião, mas esqueceu de pousar.',
    'Você clicou com confiança. Pena que a alternativa também estava errada.',
    'Vou dar um minuto para seus neurônios terminarem a reunião.',
    'Um pato está vencendo você. Nem finja que isso não aconteceu.',
    'Essa escolha tinha estilo, pena que nenhuma informação veio junto.',
    'Parabéns: você conseguiu transformar uma pergunta fácil em novela.',
    'A resposta correta pediu sua localização. Não a encontrou.',
    'Nem o botão recomendaria essa alternativa para o seu currículo.',
    'Até minha carência por migalhas já foi respondida melhor.',
    'Você errou com tanta convicção que quase parecia uma estratégia.'
  ];
  const praise=[
    'Olha só! Uma resposta inteligente. Estou quase emocionado.',
    'Acertou! Vou anotar esse momento histórico no meu reservatório de migalhas.',
    'Muito bem! Você ganhou o respeito temporário do pato.',
    'Boa! Seu cérebro deu sinal de vida.',
    'Inacreditável. Você respondeu certo sem pedir ajuda ao espelho.',
    'Acertou! Hoje o universo decidiu não dar mais uma chance ao azar.',
    'Excelente. Continue assim e talvez eu pare de zoar por uns cinco segundos.',
    'Certo! Vou fingir naturalidade, mas tome nota desse milagre.'
  ];
  let bank=[],categoriesFromData=[],round=[],studyMatches=[],studyMode=false,index=0,correct=0,wrong=0,score=0,answered=false,gameActive=false,level='Médio',enemStage=1,count=10,usedEnemIds=new Set(),usedEnemQuestionTexts=new Set(),enemQuestionHistory=[],enemHistoryLoaded=false,best=Number(localStorage.getItem('patoGPTBest')||0),ranking=JSON.parse(localStorage.getItem('patoGPTRanking')||'[]');
  els.best.textContent=best;
  function say(message,mood='neutral'){const small=document.createElement('small');small.textContent='PATOGPT FALANDO...';const p=document.createElement('p');p.textContent=message;els.duckMessage.replaceChildren(small,p);els.duckMood.textContent=mood==='good'?'Surpreso e orgulhoso':mood==='bad'?'Julgando suas escolhas':'De olho em você 👀';}
  function shuffle(array){const a=[...array];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function validQuestion(q){return q&&typeof q.pergunta==='string'&&Array.isArray(q.opcoes)&&q.opcoes.length>=2&&Number.isInteger(q.correta)&&q.correta>=0&&q.correta<q.opcoes.length&&q.opcoes.every(x=>typeof x==='string');}
  function questionId(q){return q.id===undefined||q.id===null?q.pergunta:q.id;}
  function isUnusedEnemQuestion(q){return !usedEnemIds.has(questionId(q))&&!usedEnemQuestionTexts.has(q.pergunta);}
  function restoreEnemHistory(){if(enemHistoryLoaded)return;const saved=localStorage.getItem('patoGPTUsedEnemQuestions');if(saved){const history=JSON.parse(saved);if(!Array.isArray(history)||history.some(item=>!item||!(typeof item.id==='number'||typeof item.id==='string')||typeof item.pergunta!=='string'))throw new Error('O histórico salvo de questões ENEM está inválido.');enemQuestionHistory=history;history.forEach(item=>{usedEnemIds.add(item.id);usedEnemQuestionTexts.add(item.pergunta);});}enemHistoryLoaded=true;}
  function rememberEnemQuestion(q){const record={id:questionId(q),pergunta:q.pergunta};if(usedEnemIds.has(record.id)||usedEnemQuestionTexts.has(record.pergunta))return true;usedEnemIds.add(record.id);usedEnemQuestionTexts.add(record.pergunta);enemQuestionHistory.push(record);try{localStorage.setItem('patoGPTUsedEnemQuestions',JSON.stringify(enemQuestionHistory));return true;}catch(error){console.error('Falha ao guardar o histórico de questões ENEM/Insano:',error);return false;}}
  const studyStopWords=new Set('a as o os um uma uns umas de da do das dos e eou em no na nos nas por para com que qual quais sobre como vai vou fazer estudar estude estudo prova exame cair materia materias assunto assuntos tema temas preciso precisa quero tenho tem minha meu'.split(' '));
  const studyTermAliases={porcentagem:['porcentagem','percentual','desconto','%','por cento'],percentual:['porcentagem','percentual','desconto','%','por cento'],desconto:['porcentagem','percentual','desconto','%','por cento']};
  function normalizeStudyText(text){return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  function studyTerms(text){return [...new Set((normalizeStudyText(text).match(/[a-z0-9]+/g)||[]).filter(term=>term.length>2&&!studyStopWords.has(term)))];}
  function matchesStudyTerm(text,term){return (studyTermAliases[term]||[term]).some(alias=>text.includes(alias));}
  function searchStudyQuestions(query){
    const terms=studyTerms(query);
    if(!terms.length)return [];
    const matchingCategories=categoriesFromData.filter(category=>{const normalized=normalizeStudyText(category);return terms.some(term=>normalized.includes(term)||term.includes(normalized));});
    const topicTerms=terms.filter(term=>!categoriesFromData.some(category=>{const normalized=normalizeStudyText(category);return normalized.includes(term)||term.includes(normalized);}));
    const matches=[];
    bank.forEach((question,position)=>{
      const category=normalizeStudyText(question.categoria||''),content=normalizeStudyText(`${question.pergunta} ${question.explicacao||''} ${question.opcoes.join(' ')}`);
      const categoryHits=terms.filter(term=>category.includes(term)).length,contentHits=terms.filter(term=>matchesStudyTerm(content,term)).length;
      if(categoryHits||contentHits)matches.push({question,position,score:categoryHits*5+contentHits*3,topicHit:topicTerms.some(term=>matchesStudyTerm(content,term))});
    });
    const topicMatches=topicTerms.length?matches.filter(match=>match.topicHit):[];
    const categoryMatches=matchingCategories.length?matches.filter(match=>matchingCategories.includes(match.question.categoria)):[];
    const categoryTopicMatches=matchingCategories.length?topicMatches.filter(match=>matchingCategories.includes(match.question.categoria)):[];
    let selected=topicMatches.length?topicMatches:matches;
    if(matchingCategories.length&&topicTerms.length)selected=categoryTopicMatches.length?categoryTopicMatches:categoryMatches.length?categoryMatches:selected;
    return selected.sort((a,b)=>b.score-a.score||a.position-b.position).map(match=>match.question);
  }
  function getStudyPool(){
    const category=els.category.value;
    return studyMatches.filter(question=>{
      if(category!=='Todas'&&question.categoria!==category)return false;
      if(level==='ENEM')return question.dificuldade==='ENEM'&&isUnusedEnemQuestion(question);
      if(level==='Insano')return (question.dificuldade==='Insano'||(question.dificuldade==='ENEM'&&question.nivelEnem===3))&&isUnusedEnemQuestion(question);
      return question.dificuldade===level;
    });
  }
  function updateStudyPracticeAvailability(){
    if(els.studyPractice.hidden)return;
    const available=getStudyPool();
    els.studyPractice.disabled=gameActive||!available.length;
    els.studyPractice.textContent=available.length?`Treinar ${Math.min(count,available.length)} perguntas destes assuntos`:'Sem perguntas relacionadas nesse nível/categoria';
  }
  function renderStudyPlan(query){
    els.studyResults.hidden=false;els.studyPlan.replaceChildren();
    const title=document.createElement('h4');title.textContent='Seu roteiro de revisão';els.studyPlan.append(title);
    const summary=document.createElement('p');summary.textContent=`Busca: “${query}”. Encontrei ${studyMatches.length} pergunta${studyMatches.length===1?'':'s'} relacionada${studyMatches.length===1?'':'s'} no banco.`;els.studyPlan.append(summary);
    if(!studyMatches.length){
      const empty=document.createElement('p');empty.textContent='Não encontrei esse assunto no banco. Tente escrever uma matéria ou um tópico mais curto, como “genética”, “porcentagem” ou “História”.';els.studyPlan.append(empty);els.studyPractice.hidden=true;return;
    }
    const byCategory=new Map();studyMatches.forEach(question=>byCategory.set(question.categoria,(byCategory.get(question.categoria)||0)+1));
    const categories=document.createElement('p');categories.className='study-topics';categories.textContent=`Matérias relacionadas: ${[...byCategory.keys()].join(', ')}.`;els.studyPlan.append(categories);
    const topicsTitle=document.createElement('h4');topicsTitle.textContent='Pontos para revisar';els.studyPlan.append(topicsTitle);
    const topics=document.createElement('ul');
    studyMatches.slice(0,5).forEach(question=>{
      const item=document.createElement('li');item.className='study-match';
      const questionText=document.createElement('strong');questionText.textContent=question.pergunta;item.append(questionText);
      if(question.explicacao){const explanation=document.createElement('small');explanation.textContent=question.explicacao;item.append(explanation);}
      topics.append(item);
    });
    els.studyPlan.append(topics);
    const stepsTitle=document.createElement('h4');stepsTitle.textContent='Como estudar';els.studyPlan.append(stepsTitle);
    const steps=document.createElement('ol');
    ['Revise os conceitos listados e anote dúvidas.','Resolva uma rodada personalizada sem consultar o material.','Volte às explicações das questões que errar e revise esses pontos.'].forEach(step=>{const item=document.createElement('li');item.textContent=step;steps.append(item);});
    els.studyPlan.append(steps);
    els.studyPractice.hidden=false;updateStudyPracticeAvailability();
  }
  async function runStudySearch(event){
    event.preventDefault();
    if(gameActive)return;
    if(!bank.length){const loaded=await loadBank();if(!loaded)return;}
    const query=els.studySearch.value.trim();
    if(!query){els.studySearch.focus();return;}
    studyMatches=searchStudyQuestions(query);renderStudyPlan(query);
  }
  const enemScenes={
    'Arte':['uma mostra de fotografia sobre a memória do bairro','uma instalação feita com materiais reaproveitados','uma pintura exposta fora do museu','um mural criado em oficina comunitária','uma coleção de cartazes históricos','uma escultura montada em praça pública','uma exposição de objetos cotidianos','uma série de imagens sobre paisagens urbanas'],
    'Ciências':['uma pesquisa sobre enzimas em alimentos','um estudo de herança genética em uma família','uma análise de pesticidas em uma cadeia alimentar','um experimento sobre temperatura e proteínas','um levantamento de organismos em um lago','uma investigação sobre qualidade do ar','uma observação de microrganismos no solo','um estudo sobre energia em ecossistemas'],
    'Cotidiano':['uma conta de água de uma residência','uma feira de produtores locais','a coleta seletiva de um condomínio','o consumo de energia de uma escola','o deslocamento diário de moradores','a compra de produtos duráveis','uma horta mantida por vizinhos','o descarte de aparelhos eletrônicos'],
    'Cultura':['uma celebração transmitida entre gerações','a circulação de artistas independentes em plataformas','um festival organizado por moradores','o registro de saberes tradicionais','a divulgação de música regional','a preservação de uma língua local','uma exposição sobre identidades comunitárias','a transformação de uma festa popular'],
    'Esportes':['uma corrida organizada pela escola','um treino de resistência em grupo','uma atividade física adaptada','uma equipe que analisa tempos de prova','um torneio comunitário','um programa de esporte inclusivo','um grupo que compara frequência cardíaca','uma competição com atletas de diferentes idades'],
    'Geografia':['um bairro com pouca arborização','uma bacia hidrográfica urbanizada','o deslocamento entre municípios vizinhos','uma área costeira ocupada','uma região com longos períodos de estiagem','a expansão de uma cidade sobre áreas verdes','um mapa de fluxos de transporte','um território sujeito a chuvas intensas'],
    'História':['dois jornais sobre a mesma greve','um conjunto de cartas de trabalhadores','uma fábrica em processo de mecanização','um monumento contestado por moradores','um arquivo sobre a vida urbana','um relato produzido durante uma mudança política','uma fotografia de uma manifestação','uma exposição sobre memória coletiva'],
    'Literatura':['um conto narrado por uma personagem','um poema sobre a pressa nas cidades','um romance construído com cartas','uma narrativa de lembranças contraditórias','um texto que descreve uma paisagem','um conto com narrador observador','um poema que aproxima imagens inesperadas','uma obra que alterna diferentes vozes'],
    'Lógica':['uma pesquisa que compara dois bairros','uma regra de funcionamento de um alarme','uma campanha que apresenta uma conclusão','um relatório com dados incompletos','uma hipótese sobre hábitos de leitura','uma avaliação de resultados de uma política','um argumento divulgado em rede social','uma análise de causas e consequências'],
    'Matemática':['uma cooperativa que planeja sua produção','uma equipe que compara tempos de entrega','um terreno retangular junto a um muro','uma pesquisa com dados de consumo','uma receita ajustada para mais pessoas','um reservatório com vazão constante','uma associação que organiza seus gastos','uma análise de preços em uma feira'],
    'Música':['dois instrumentos que executam a mesma nota','uma composição com acentos rítmicos deslocados','uma festa que mistura sons tradicionais e eletrônicos','um conjunto de percussão comunitário','uma gravação feita em espaços diferentes','um arranjo que combina instrumentos acústicos','uma canção transmitida oralmente','uma apresentação que explora sons do cotidiano'],
    'Natureza':['uma espécie exótica em uma lagoa','um lago que recebe fertilizantes','fragmentos de mata separados por uma estrada','um manguezal próximo a uma cidade','um solo exposto após retirada da vegetação','um rio com excesso de nutrientes','uma área em recuperação ecológica','um ecossistema com espécies interdependentes'],
    'Português':['um aviso dirigido a estudantes','um artigo de opinião com dados de pesquisa','uma campanha de vacinação','uma notícia sobre transporte público','um texto que usa pronomes sem referente claro','uma mensagem de utilidade pública','um anúncio voltado a jovens leitores','um debate sobre políticas sociais'],
    'Tecnologia':['um aplicativo que pede acesso à localização','um sistema automatizado de seleção','um modelo usado por uma prefeitura','uma plataforma de recomendação de conteúdo','um serviço que armazena dados pessoais','um algoritmo treinado com registros históricos','uma decisão digital que pode ser contestada','um sistema que classifica solicitações']
  };
  const enemFrames={
    'Arte':['com mediação de estudantes','em espaço de circulação pública','com participação de artistas locais'],
    'Ciências':['com protocolo replicado por diferentes turmas','com amostra de controle','em coleta realizada ao longo de várias semanas'],
    'Cotidiano':['com registro de consumo mensal','em ação organizada pelos moradores','com comparação entre alternativas disponíveis'],
    'Cultura':['com participação de seus praticantes','em projeto comunitário','com transmissão entre gerações'],
    'Esportes':['com acompanhamento de profissionais','em atividade aberta à comunidade','com registro comparativo dos resultados'],
    'Geografia':['em análise territorial','com dados de campo','em planejamento municipal'],
    'História':['com autoria e data identificadas','em comparação com registros oficiais','em debate público'],
    'Literatura':['em leitura coletiva','com análise do contexto de produção','em atividade escolar'],
    'Lógica':['a partir de dados observacionais','com hipótese previamente definida','em relatório de pesquisa'],
    'Matemática':['com medidas registradas','em estudo comparativo','com planejamento de recursos'],
    'Música':['em escuta comparativa','com registro sonoro','em apresentação aberta ao público'],
    'Natureza':['com acompanhamento ao longo do tempo','em estudo de campo','em área de preservação'],
    'Português':['para leitores de diferentes faixas etárias','em circulação nas redes sociais','com foco em leitores jovens'],
    'Tecnologia':['sob auditoria independente','com dados de treinamento documentados','em serviço público digital']
  };
  function makeEnemQuestion(category,variant,tier){
    const scene=`uma situação envolvendo ${enemScenes[category][variant%enemScenes[category].length]}, ${enemFrames[category][Math.floor(variant/enemScenes[category].length)%enemFrames[category].length]}`,n=variant+1;
    const make=(pergunta,resposta,distratores,explicacao)=>{const correta=variant%4,opcoes=[...distratores];opcoes.splice(correta,0,resposta);return{id:`enem-auto-${category}-${n}`,categoria:category,dificuldade:'ENEM',nivelEnem:tier,pergunta,opcoes,correta,explicacao};};
    if(category==='Arte'){
      if(tier===1)return make(`Em ${scene}, ${4+n} objetos comuns são apresentados em um espaço expositivo. O deslocamento desses objetos de seu uso habitual permite ao público`, 'reinterpretar elementos cotidianos em outro contexto',['identificar a obra apenas por seu preço','considerar que somente técnicas antigas são artísticas','ignorar a relação entre objeto e espaço'], 'A mudança de contexto pode modificar a percepção e os sentidos atribuídos a objetos comuns.');
      if(tier===2)return make(`Em ${scene}, diferentes perspectivas e materiais são combinados na mesma obra. Essa escolha evidencia que a linguagem artística pode`, 'construir sentidos por meio da combinação de referências',['eliminar a interpretação do público','reproduzir obrigatoriamente um único ponto de vista','separar a forma do contexto social'], 'A articulação de linguagens e pontos de vista é uma escolha expressiva que orienta a interpretação.');
      return make(`Em ${scene}, moradores participam da criação e discutem a permanência da obra no espaço comum. A situação revela que a arte pública também envolve`, 'memória, pertencimento e participação social',['neutralidade dos espaços urbanos','ausência de conflitos sobre o patrimônio','decisões restritas ao mercado de arte'], 'A participação local relaciona a obra às disputas de memória e ao uso coletivo do espaço.');
    }
    if(category==='Ciências'){
      if(tier===1){const temp=55+2*(n%13);return make(`Em ${scene}, uma enzima ativa a 37 °C perde atividade após ser aquecida a ${temp} °C. Isso ocorre porque a temperatura elevada pode`, 'alterar a estrutura da proteína e o formato do sítio ativo',['converter a enzima em material genético','aumentar sempre a velocidade da reação','impedir qualquer movimento molecular'], 'Temperaturas elevadas podem desnaturar proteínas e dificultar a ligação ao substrato.');}
      if(tier===2)return make(`Em ${scene}, dois indivíduos sem sintomas são portadores de um alelo recessivo. Para cada gestação, a probabilidade de um descendente receber duas cópias recessivas é`, '25%',['0%','50%','75%'], 'No cruzamento entre dois heterozigotos, um quarto dos genótipos esperados é homozigoto recessivo.');
      return make(`Em ${scene}, um composto persistente aparece em concentrações maiores nos predadores do que nos produtores. O padrão é explicado pela`, 'acumulação do composto ao longo da cadeia alimentar',['diluição completa da substância em cada nível trófico','produção do composto pelos predadores','transferência crescente de energia entre níveis'], 'Substâncias persistentes podem se acumular nos organismos e se concentrar nos níveis tróficos superiores.');
    }
    if(category==='Cotidiano'){
      if(tier===1){const rate=1+n%5,liters=rate*1440;return make(`Em ${scene}, um vazamento perde ${rate} litro${rate===1?'':'s'} por minuto. Mantida a vazão, o desperdício em um dia é de`, `${liters.toLocaleString('pt-BR')} litros`,[`${(liters-rate).toLocaleString('pt-BR')} litros`,`${(liters+rate).toLocaleString('pt-BR')} litros`,`${(rate*60).toLocaleString('pt-BR')} litros`], 'Um dia tem 1.440 minutos; basta multiplicar a vazão por esse intervalo.');}
      if(tier===2)return make(`Ao comparar opções em ${scene}, uma delas custa menos no início, mas dura menos e gera mais resíduos. Uma decisão responsável considera`, 'o custo e os impactos durante o uso e o descarte',['somente o preço anunciado','apenas a aparência da embalagem','a quantidade de publicidade recebida'], 'A avaliação do ciclo de vida inclui durabilidade, reposição e descarte.');
      return make(`Em ${scene}, os moradores definem juntos como usar o espaço e distribuir a produção. Além do benefício material, a iniciativa fortalece`, 'a participação comunitária e a cooperação local',['a dependência de decisões externas','a concentração de renda em fornecedores distantes','a impermeabilização do solo'], 'A gestão coletiva amplia a participação e pode fortalecer redes locais.');
    }
    if(category==='Cultura'){
      if(tier===1)return make(`Em ${scene}, praticantes ensinam cantos e saberes a novas gerações. Para preservar esse patrimônio imaterial, é essencial`, 'garantir a continuidade da prática com participação de seus detentores',['substituir a celebração por um registro sem os praticantes','impedir toda adaptação cultural','transferir as decisões exclusivamente a patrocinadores'], 'O patrimônio imaterial permanece vivo por transmissão e participação comunitária.');
      if(tier===2)return make(`Em ${scene}, recomendações digitais privilegiam expressões já populares. Uma ação favorável à diversidade cultural é`, 'ampliar a circulação de produções menos representadas',['restringir o acesso a todas as obras digitais','recomendar somente o conteúdo mais ouvido','eliminar a produção independente'], 'Ampliar visibilidade e circulação ajuda a diversificar o acesso cultural.');
      return make(`Em ${scene}, o crescimento do público gera debate sobre quem define a representação da tradição. Uma organização respeitosa deve`, 'incluir os grupos locais nas decisões sobre a celebração',['padronizar a manifestação em todas as regiões','retirar referências à memória comunitária','entregar toda a programação aos patrocinadores'], 'A participação dos grupos detentores preserva sua autonomia cultural.');
    }
    if(category==='Esportes'){
      if(tier===1)return make(`Durante ${scene}, a respiração e a frequência cardíaca aumentam. Essas respostas ajudam a`, 'fornecer mais oxigênio e nutrientes aos músculos ativos',['interromper a circulação sanguínea','reduzir a produção de energia celular','eliminar a necessidade de ventilação pulmonar'], 'O sistema cardiorrespiratório atende à maior demanda dos tecidos durante o exercício.');
      if(tier===2)return make(`Em ${scene}, regras, materiais e espaço são adaptados para participantes com habilidades distintas. O objetivo é`, 'ampliar o acesso e a participação na prática esportiva',['selecionar apenas os participantes mais rápidos','uniformizar os resultados de todos','eliminar a cooperação entre jogadores'], 'Adaptações podem remover barreiras e permitir participação mais ampla.');
      {const base=10+n%25,mediana=base+4;return make(`Em ${scene}, os tempos registrados foram ${base}, ${base+2}, ${base+4}, ${base+6} e ${base+40} minutos. Para representar o valor central sem grande influência do atraso extremo, usa-se`, `a mediana, igual a ${mediana} minutos`,[`a média, igual a ${mediana+5} minutos`,`a amplitude, igual a ${mediana+26} minutos`,`a soma, igual a ${mediana*5} minutos`], 'A mediana é o valor central dos dados ordenados e sofre menos influência de valores extremos.');}
    }
    if(category==='Geografia'){
      if(tier===1)return make(`Em ${scene}, a arborização de ruas contribui para reduzir a temperatura local porque`, 'oferece sombra e favorece a evapotranspiração',['aumenta a absorção de calor pelo asfalto','impede a circulação do ar','substitui todos os sistemas de drenagem'], 'Sombra e evapotranspiração ajudam a reduzir o aquecimento urbano.');
      if(tier===2)return make(`Em ${scene}, a retirada de vegetação e a impermeabilização do solo podem`, 'aumentar o escoamento superficial e o risco de enchentes',['elevar a infiltração de água no solo','eliminar o transporte de sedimentos','impedir a ocorrência de chuvas intensas'], 'A impermeabilização reduz infiltração e pode agravar enchentes e erosão.');
      return make(`Em ${scene}, trabalhadores residem em municípios periféricos e se deslocam diariamente para a metrópole. Esse fluxo é chamado de`, 'migração pendular',['transumância sazonal','êxodo rural sem deslocamento diário','migração internacional definitiva'], 'O deslocamento cotidiano entre municípios para trabalho ou estudo caracteriza a migração pendular.');
    }
    if(category==='História'){
      if(tier===1)return make(`Em ${scene}, cada publicação enfatiza aspectos diferentes do acontecimento. A comparação das fontes permite reconhecer que elas`, 'selecionam e interpretam fatos a partir de perspectivas',['são necessariamente neutras','dispensam a análise do contexto','apresentam sempre informações falsas'], 'A crítica histórica considera autoria, contexto e interesses envolvidos na produção das fontes.');
      if(tier===2)return make(`Em ${scene}, a mecanização amplia a produção e reorganiza as tarefas nas fábricas. Uma consequência histórica desse processo foi`, 'a formação de um operariado urbano',['o desaparecimento imediato das cidades','o fim das desigualdades sociais','a substituição da indústria pela agricultura de subsistência'], 'A industrialização concentrou trabalhadores nas fábricas e contribuiu para a formação do operariado.');
      return make(`Em ${scene}, grupos sociais questionam a homenagem a uma figura histórica. O debate mostra que a memória pública`, 'é construída e disputada por diferentes grupos',['se torna imutável após a inauguração de um monumento','depende somente de documentos oficiais','não se relaciona com questões do presente'], 'Disputas sobre homenagens revelam conflitos acerca das narrativas valorizadas coletivamente.');
    }
    if(category==='Literatura'){
      if(tier===1)return make(`Em ${scene}, o narrador conhece apenas os pensamentos de uma personagem e relata os demais por gestos. Esse recurso`, 'limita o ponto de vista oferecido ao leitor',['elimina a existência de outras personagens','impede o uso de diálogos','torna a narrativa um documento objetivo'], 'A focalização restrita aproxima a leitura da perspectiva de uma personagem.');
      if(tier===2)return make(`Em ${scene}, uma imagem associa a cidade a um labirinto e o relógio à pressa. A combinação sugere`, 'desorientação e aceleração do cotidiano',['orientação simples e tempo lento','ausência de deslocamentos urbanos','retorno obrigatório a uma paisagem rural'], 'A metáfora articula labirinto e relógio para expressar pressa e desorientação.');
      return make(`Em ${scene}, lembranças e documentos apresentam versões contraditórias. A estrutura leva o leitor a`, 'construir sentidos diante de perspectivas incompletas',['aceitar uma única versão sem questionamento','tratar a memória como registro totalmente objetivo','desconsiderar a relação entre forma e conteúdo'], 'A fragmentação torna a reconstrução dos acontecimentos parte da leitura.');
    }
    if(category==='Lógica'){
      if(tier===1)return make(`Em ${scene}, duas variáveis aparecem associadas em uma amostra. Sem outras evidências, essa observação não permite concluir que`, 'uma variável causa a outra',['há uma associação a ser investigada','os dados podem orientar novas hipóteses','as variáveis foram observadas conjuntamente'], 'Correlação, isoladamente, não demonstra causalidade.');
      if(tier===2)return make(`Uma regra afirma: “Se o alarme dispara, a luz acende”. Em ${scene}, observa-se que a luz não acendeu. Admitindo a regra válida, conclui-se que`, 'o alarme não disparou',['o alarme disparou necessariamente','a luz permanece sempre acesa','a regra prova que o sensor está quebrado'], 'Pela contraposição da condicional, a ausência da consequência implica a ausência do antecedente.');
      return make(`Em ${scene}, uma proposta é defendida apenas com a afirmação de que “todos sabem que funciona”. Para avaliar o argumento, é necessário`, 'solicitar evidências e critérios de avaliação',['aceitá-lo por sua popularidade','substituir a análise por uma votação','ignorar qualquer experiência prática'], 'A popularidade de uma afirmação não comprova sua eficácia.');
    }
    if(category==='Matemática'){
      if(tier===1){const units=12+2*(n%7),perUnit=2+n%4,multiplier=2+n%4,total=perUnit*multiplier;return make(`Em ${scene}, ${units} unidades exigem ${perUnit*units} kg de matéria-prima. Mantida a proporção, para ${units*multiplier} unidades serão necessários`, `${total*units} kg`,[`${(total*units)-units} kg`,`${(total*units)+units} kg`,`${perUnit*units} kg`], 'A quantidade de matéria-prima varia diretamente com o número de unidades.');}
      if(tier===2){const base=10+n%30,mediana=base+4;return make(`Em ${scene}, cinco valores ordenados são ${base}, ${base+2}, ${base+4}, ${base+6} e ${base+40}. A mediana é`, `${mediana}`,[`${base+2}`,`${base+6}`,`${base+10}`], 'A mediana dos cinco valores é o terceiro elemento da lista ordenada.');}
      {const perimeter=120+4*(n%10),x=perimeter/4,y=perimeter/2,answer=`${x} m e ${y} m`;return make(`Em ${scene}, ${perimeter} m de cerca delimitam três lados de um retângulo junto a um muro. Para maximizar a área, as dimensões perpendiculares e paralela ao muro devem ser`, answer,[`${x-5} m e ${y+10} m`,`${x+5} m e ${y-10} m`,`${x/2} m e ${y*1.5} m`], 'A área é máxima quando cada lado perpendicular mede um quarto do comprimento total de cerca e o lado paralelo mede metade.');}
    }
    if(category==='Música'){
      if(tier===1)return make(`Em ${scene}, dois instrumentos executam a mesma nota com igual intensidade, mas são reconhecidos como diferentes. Essa distinção depende do`, 'timbre',['andamento','silêncio','compasso'], 'O timbre permite distinguir fontes sonoras mesmo quando altura e intensidade coincidem.');
      if(tier===2)return make(`Em ${scene}, os acentos aparecem em posições inesperadas em relação à pulsação. Esse recurso pode criar`, 'deslocamento e balanço rítmico',['ausência obrigatória de pulso','mudança automática de tonalidade','desorganização sem qualquer padrão'], 'A síncope desloca acentos sem necessariamente eliminar a pulsação.');
      return make(`Em ${scene}, referências tradicionais são combinadas a recursos eletrônicos. A criação evidencia que a tradição musical`, 'pode ser reelaborada em diálogo com novas tecnologias',['só existe quando não sofre mudanças','perde todo significado ao incorporar novos instrumentos','é independente dos contextos sociais'], 'Práticas musicais podem preservar referências coletivas enquanto se transformam.');
    }
    if(category==='Natureza'){
      if(tier===1)return make(`Em ${scene}, uma espécie exótica compete com espécies nativas por alimento. Uma consequência possível é`, 'a redução de populações nativas e a alteração de relações ecológicas',['o aumento garantido de todas as espécies','a interrupção automática da reprodução da invasora','a ausência de efeitos no ecossistema'], 'A competição pode reduzir populações e modificar relações ecológicas.');
      if(tier===2)return make(`Em ${scene}, o excesso de nutrientes favorece a proliferação de algas; sua decomposição reduz o oxigênio dissolvido. O processo é chamado de`, 'eutrofização',['sucessão primária','fixação de nitrogênio atmosférico','formação de rochas magmáticas'], 'O enriquecimento por nutrientes pode causar proliferação de algas e consumo de oxigênio.');
      return make(`Em ${scene}, a criação de corredores entre fragmentos de habitat pode`, 'favorecer deslocamentos e fluxo gênico entre populações',['aumentar o isolamento entre áreas','impedir toda interação entre espécies','eliminar a necessidade de conservar habitats'], 'Corredores ecológicos podem conectar habitats e facilitar a troca genética.');
    }
    if(category==='Português'){
      if(tier===1)return make(`Em ${scene}, lê-se: “Os alunos falaram com os professores quando eles chegaram”. A ambiguidade ocorre porque “eles” pode retomar`, 'os alunos ou os professores',['somente os alunos','somente os professores','nenhum termo anterior'], 'O pronome no plural pode retomar qualquer um dos dois grupos mencionados.');
      if(tier===2)return make(`Em ${scene}, a autora apresenta dados, explica sua origem e os relaciona à tese. Essa estratégia busca`, 'sustentar a tese com evidências verificáveis',['substituir argumentos por insultos','impedir a avaliação das fontes','transformar opinião em dado automaticamente'], 'Dados contextualizados apoiam a argumentação e permitem avaliação pelo leitor.');
      return make(`Em ${scene}, frases curtas e verbos no imperativo orientam a população. Essas escolhas são adequadas porque`, 'ajustam a linguagem ao propósito de orientar e mobilizar',['tornam a informação necessariamente falsa','eliminam a necessidade de clareza','impedem a circulação em meios digitais'], 'Recursos linguísticos são escolhidos de acordo com o público e a finalidade comunicativa.');
    }
    if(category==='Tecnologia'){
      if(tier===1)return make(`Em ${scene}, o serviço solicita uma permissão que não é necessária à função usada. Uma medida de proteção é`, 'revisar e limitar as permissões ao necessário',['conceder todos os acessos sem verificar','publicar a senha do serviço','desativar atualizações de segurança'], 'Limitar permissões reduz a coleta de dados desnecessários.');
      if(tier===2)return make(`Em ${scene}, os dados históricos sub-representam determinados grupos. Mesmo sem instruções discriminatórias, o sistema pode`, 'reproduzir desigualdades presentes nos dados',['garantir decisões sempre imparciais','eliminar a necessidade de auditoria','corrigir automaticamente a falta de representatividade'], 'Modelos podem reproduzir vieses dos dados utilizados no treinamento.');
      return make(`Em ${scene}, decisões automatizadas não podem ser explicadas aos cidadãos. Para ampliar a responsabilidade pública, é importante`, 'documentar critérios, auditar resultados e permitir contestação',['manter o sistema sem documentação','impedir qualquer revisão humana','ocultar os objetivos do modelo'], 'Transparência, auditoria e contestação ajudam a identificar erros e responsabilizar decisões.');
    }
    throw new Error(`Não há modelo de questão ENEM para a matéria ${category}.`);
  }
  function generateEnemQuestions(categories,total){const generated=[];for(let i=0;i<total;i++){const category=categories[i%categories.length],variant=Math.floor(i/categories.length),tier=Math.floor(variant/23)+1;generated.push(makeEnemQuestion(category,variant,tier));}return generated;}
  function makeInsaneQuestion(category,variant){
    const n=variant+1,scene=`${enemScenes[category][variant%enemScenes[category].length]} (${enemFrames[category][Math.floor(variant/enemScenes[category].length)%enemFrames[category].length]})`,fmt=value=>Number(value.toFixed(2)).toLocaleString('pt-BR');
    const make=(pergunta,resposta,distratores,explicacao)=>{const correta=variant%4,opcoes=[...distratores];if(opcoes.length!==3||new Set([resposta,...opcoes]).size!==4)throw new Error(`Opções repetidas na questão Insano de ${category}, variação ${n}.`);opcoes.splice(correta,0,resposta);return{id:`insano-auto-${category}-${n}`,categoria:category,dificuldade:'Insano',nivelEnem:4,pergunta,opcoes,correta,explicacao};};
    if(category==='Arte'){
      const visitors=1000+10*n,positive=Math.round(visitors*(20+n%31)/100);
      return make(`Em ${scene}, ${positive} de ${visitors} visitantes associaram uma instalação à memória do bairro. Qual interpretação respeita melhor os limites desse levantamento?`,'A recepção registrada depende do público e do contexto, sem definir um sentido único para a obra',['A maioria dos visitantes prova que a obra tem um único significado universal','A contagem substitui a análise dos materiais e das escolhas artísticas','A interpretação do público torna irrelevante a intenção e o contexto de criação'],'Dados de recepção ajudam a analisar a experiência do público, mas não esgotam os sentidos de uma obra.');
    }
    if(category==='Ciências'){
      const qPermille=100+5*n,qPercent=qPermille/10,pPercent=100-qPercent,recessive=qPercent*qPercent/100,dominant=pPercent*pPercent/100,heterozygous=2*pPercent*qPercent/100;
      return make(`Em ${scene}, uma população está em equilíbrio de Hardy-Weinberg e a frequência do alelo recessivo é ${fmt(qPercent)}%. Qual é a frequência esperada de indivíduos homozigotos recessivos?`,`${fmt(recessive)}%`,[`${fmt(dominant)}%`,`${fmt(heterozygous)}%`,`${fmt(qPercent)}%`],'No equilíbrio, a frequência de homozigotos recessivos é q²; como q está em proporção, calcula-se o quadrado da frequência do alelo.');
    }
    if(category==='Cotidiano'){
      const consumption=150+10*n,tariffCents=65+n%13,cost=consumption*tariffCents/100;
      return make(`Em ${scene}, uma residência consome ${consumption} kWh no mês e paga R$ ${fmt(tariffCents/100)} por kWh. Sem taxas adicionais, qual é o custo desse consumo?`,`R$ ${fmt(cost)}`,[`R$ ${fmt(cost*1.15)}`,`R$ ${fmt(cost*0.85)}`,`R$ ${fmt(consumption+tariffCents/100)}`],'O custo mensal é o consumo em kWh multiplicado pela tarifa por kWh.');
    }
    if(category==='Cultura'){
      const budget=12000+250*n,share=20+n%31,amount=budget*share/100;
      return make(`Em ${scene}, um orçamento de R$ ${fmt(budget)} reserva ${share}% para remunerar os detentores locais de um saber tradicional. Qual valor deve ser destinado a essa participação?`,`R$ ${fmt(amount)}`,[`R$ ${fmt(budget*(share+10)/100)}`,`R$ ${fmt(budget*(share-10)/100)}`,`R$ ${fmt(budget/share)}`],'A parcela destinada ao grupo é obtida multiplicando o orçamento pela porcentagem e dividindo por 100.');
    }
    if(category==='Esportes'){
      const distance=5+n,minutes=30+3*(n%31),speed=distance*60/minutes;
      return make(`Em ${scene}, uma atleta percorre ${distance} km em ${minutes} minutos. Qual foi sua velocidade média aproximada?`,`${fmt(speed)} km/h`,[`${fmt(minutes/distance)} km/h`,`${fmt(speed+12)} km/h`,`${fmt(Math.max(0.1,speed-12))} km/h`],'Converta o tempo para horas e divida a distância pelo tempo: velocidade média = distância ÷ tempo.');
    }
    if(category==='Geografia'){
      const population=60000+1250*n,area=40+3*(n%30),density=population/area;
      return make(`Em ${scene}, um município tem ${population.toLocaleString('pt-BR')} habitantes distribuídos por ${area} km². Qual é a densidade demográfica aproximada?`,`${fmt(density)} hab./km²`,[`${fmt(density+100)} hab./km²`,`${fmt(Math.max(1,density-100))} hab./km²`,`${fmt(population*area)} hab./km²`],'A densidade demográfica corresponde à população dividida pela área.');
    }
    if(category==='História'){
      const year=1850+n;
      return make(`Em ${year}, um jornal defende uma reforma política enquanto cartas de trabalhadores descrevem seus efeitos locais. Para produzir uma interpretação histórica consistente, é necessário`,'comparar autoria, finalidade e contexto de produção de cada fonte',['tomar o jornal como relato neutro por ter sido publicado na época','descartar as cartas por apresentarem experiências particulares','usar apenas a fonte que confirma a interpretação inicial'],'Fontes históricas são produzidas por sujeitos situados; a comparação crítica permite analisar interesses e perspectivas.');
    }
    if(category==='Literatura'){
      const situations=['uma narradora relata a própria infância décadas depois','um personagem descreve um conflito sem conhecer os motivos dos demais','um diário apresenta lacunas entre acontecimentos decisivos','duas vozes narram o mesmo encontro de modos incompatíveis'];
      return make(`No capítulo ${n}, ${situations[variant%4]}. Qual procedimento de leitura é mais adequado?`,'observar como a posição e os limites de cada voz afetam a construção dos acontecimentos',['tratar toda fala narrativa como registro objetivo e completo','ignorar a organização temporal porque há personagens','supor que versões divergentes anulam qualquer sentido'],'Focalização, temporalidade e confiabilidade do narrador orientam o modo como o leitor reconstrói a narrativa.');
    }
    if(category==='Lógica'){
      const prevalence=2+n,sensitivity=80+n%15,specificity=90+n%9,population=10000,positiveCases=population*prevalence/100,negativeCases=population-positiveCases,truePositive=positiveCases*sensitivity/100,falsePositive=negativeCases*(100-specificity)/100,ppv=truePositive/(truePositive+falsePositive)*100;
      const used=new Set([`${fmt(ppv)}%`]),distractors=[prevalence,sensitivity,100-specificity].map(value=>{let option=`${fmt(value)}%`;while(used.has(option)){value=(value+1)%100;option=`${fmt(value)}%`;}used.add(option);return option;});
      return make(`Em ${scene}, um teste é aplicado a ${population.toLocaleString('pt-BR')} pessoas. A prevalência é ${prevalence}%, a sensibilidade ${sensitivity}% e a especificidade ${specificity}%. Entre os resultados positivos, qual porcentagem corresponde aproximadamente a verdadeiros positivos?`,`${fmt(ppv)}%`,distractors,'A proporção de verdadeiros positivos entre todos os resultados positivos é VP ÷ (VP + FP); prevalência e especificidade também precisam ser consideradas.');
    }
    if(category==='Matemática'){
      const perimeter=100+2*n,side=perimeter/4,longSide=perimeter/2;
      return make(`Em ${scene}, ${perimeter} m de cerca delimitam três lados de um retângulo junto a um muro. Para maximizar a área, quanto medem cada lado perpendicular ao muro e o lado paralelo, respectivamente?`,`${fmt(side)} m e ${fmt(longSide)} m`,[`${fmt(side+2)} m e ${fmt(longSide-4)} m`,`${fmt(side-2)} m e ${fmt(longSide+4)} m`,`${fmt(perimeter/3)} m e ${fmt(perimeter/3)} m`],'Com a soma fixa dos três lados, a área máxima ocorre quando cada lado perpendicular mede um quarto da cerca e o lado paralelo mede metade.');
    }
    if(category==='Música'){
      const bpm=60+2*n,beats=3+n%2,bars=2+n%5,duration=bars*beats*60/bpm;
      return make(`Em ${scene}, uma composição está a ${bpm} batidas por minuto, em compasso ${beats}/4. Quanto dura aproximadamente uma frase de ${bars} compassos?`,`${fmt(duration)} s`,[`${fmt(beats*60/bpm)} s`,`${fmt(duration+2)} s`,`${fmt(Math.max(0.1,duration-2))} s`],'A duração de uma batida é 60 ÷ BPM; multiplique pelo número de tempos por compasso e pelo número de compassos.');
    }
    if(category==='Natureza'){
      const energy=100000+1000*n,afterThreeTransfers=energy/1000;
      return make(`Em ${scene}, um produtor armazena ${energy.toLocaleString('pt-BR')} kJ. Se apenas 10% da energia passa a cada nível trófico, quanta energia chega ao consumidor após três transferências?`,`${fmt(afterThreeTransfers)} kJ`,[`${fmt(afterThreeTransfers*10)} kJ`,`${fmt(afterThreeTransfers/10)} kJ`,`${fmt(energy*0.1)} kJ`],'A cada transferência, multiplica-se por 0,1; após três transferências, a energia é multiplicada por 0,1³.');
    }
    if(category==='Português'){
      const sample=1000+20*n,support=300+7*n;
      return make(`Uma reportagem sobre ${scene} informa que ${support} de ${sample} entrevistados apoiam uma proposta. Qual conclusão é mais rigorosa?`,'O resultado descreve a amostra; generalizações dependem de amostragem e método adequados',['A porcentagem prova que toda a população pensa da mesma forma','O dado elimina a necessidade de identificar a fonte','A quantidade de respostas, sozinha, demonstra causalidade'],'Dados precisam ser contextualizados por fonte, método e representatividade antes de sustentar generalizações.');
    }
    if(category==='Tecnologia'){
      const negatives=400+20*n,falsePositives=10+n,falsePositiveRate=falsePositives/negatives*100;
      return make(`Em ${scene}, um classificador marca incorretamente ${falsePositives} casos positivos entre ${negatives} casos que eram negativos. Qual é a taxa de falsos positivos?`,`${fmt(falsePositiveRate)}%`,[`${fmt(falsePositiveRate+5)}%`,`${fmt(Math.max(0.1,falsePositiveRate-5))}%`,`${fmt(falsePositives/100)}%`],'A taxa de falsos positivos é FP ÷ (FP + VN), isto é, os falsos positivos divididos por todos os casos realmente negativos.');
    }
    throw new Error(`Não há modelo de questão Insano para a matéria ${category}.`);
  }
  function generateInsaneQuestions(categories,total){const generated=[];for(let i=0;i<total;i++){const category=categories[i%categories.length],variant=Math.floor(i/categories.length);generated.push(makeInsaneQuestion(category,variant));}return generated;}
  async function loadBank(){try{const response=await fetch('./dados.json',{cache:'no-store'});if(!response.ok)throw new Error(`dados.json retornou HTTP ${response.status}`);const data=await response.json();if(!data||!Array.isArray(data.perguntas))throw new Error('O arquivo não contém a lista perguntas.');categoriesFromData=Array.isArray(data.categorias)?data.categorias.filter(cat=>typeof cat==='string'&&cat.trim()):[];if(!categoriesFromData.length)throw new Error('Não encontrei matérias para montar as questões ENEM.');if(!Number.isInteger(data.questoesEnemGeradasNaCarga)||data.questoesEnemGeradasNaCarga<0)throw new Error('O arquivo não informa quantas questões ENEM devem ser geradas.');if(!Number.isInteger(data.questoesInsanasGeradasNaCarga)||data.questoesInsanasGeradasNaCarga<0)throw new Error('O arquivo não informa quantas questões Insano devem ser geradas.');restoreEnemHistory();bank=data.perguntas.filter(validQuestion);bank.push(...generateEnemQuestions(categoriesFromData,data.questoesEnemGeradasNaCarga));bank.push(...generateInsaneQuestions(categoriesFromData,data.questoesInsanasGeradasNaCarga));if(bank.length<1)throw new Error('Não encontrei perguntas válidas.');populateCategories();return true;}catch(error){console.error('Falha ao carregar o banco de perguntas:',error);say(`Falha ao carregar o banco: ${error.message}`,'bad');els.question.textContent='O pato não conseguiu abrir o banco!';els.questionHint.textContent='Confira dados.json e o histórico salvo neste navegador.';return false;}}
  function populateCategories(){const categories=[...new Set([...categoriesFromData,...bank.map(q=>q.categoria).filter(Boolean)])].sort((a,b)=>a.localeCompare(b,'pt-BR'));const current=els.category.value;els.category.replaceChildren();const all=document.createElement('option');all.value='Todas';all.textContent='Todas as categorias';els.category.append(all);categories.forEach(cat=>{const opt=document.createElement('option');opt.value=cat;opt.textContent=cat;els.category.append(opt);});if(categories.includes(current))els.category.value=current;}
  function planSubjectRound(pool,requestedCount){
    const remainingByCategory=new Map();
    pool.forEach(q=>remainingByCategory.set(q.categoria,(remainingByCategory.get(q.categoria)||0)+1));
    const categories=shuffle([...remainingByCategory.keys()]),subjects=[],plannedByCategory=new Map();
    while(subjects.length<requestedCount){
      const cycle=shuffle(categories.filter(subject=>(plannedByCategory.get(subject)||0)<remainingByCategory.get(subject)));
      if(!cycle.length)break;
      if(subjects.length&&cycle.length>1&&cycle[0]===subjects[subjects.length-1]){
        const swap=cycle.findIndex((subject,i)=>i>0&&subject!==subjects[subjects.length-1]);
        [cycle[0],cycle[swap]]=[cycle[swap],cycle[0]];
      }
      for(const subject of cycle){
        if(subjects.length>=requestedCount)break;
        subjects.push(subject);
        plannedByCategory.set(subject,(plannedByCategory.get(subject)||0)+1);
      }
    }
    return subjects;
  }
  function pickQuestionRound(pool,requestedCount,balanceCategories){
    if(!balanceCategories)return shuffle(pool).slice(0,requestedCount);
    const groups=new Map();
    shuffle(pool).forEach(q=>{const key=q.categoria||'Outras';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);});
    const keys=shuffle([...groups.keys()]),chosen=[];
    while(chosen.length<requestedCount){
      let added=false;
      for(const key of keys){const items=groups.get(key);if(items.length&&chosen.length<requestedCount){chosen.push(items.pop());added=true;}}
      if(!added)break;
    }
    return shuffle(chosen);
  }
  function chooseRound(){
    const category=els.category.value;
    if(level==='ENEM'){
      const pool=bank.filter(q=>q.dificuldade==='ENEM'&&Number.isInteger(q.nivelEnem)&&(category==='Todas'||q.categoria===category)&&isUnusedEnemQuestion(q));
      const subjects=planSubjectRound(pool,count);
      if(!subjects.length){say('Não encontrei perguntas ENEM inéditas para essa matéria.','bad');return false;}
      round=subjects.map(categoria=>({categoria}));
      enemStage=1;
      return true;
    }
    let pool=level==='Insano'
      ?bank.filter(q=>(q.dificuldade==='Insano'||(q.dificuldade==='ENEM'&&q.nivelEnem===3))&&(category==='Todas'||q.categoria===category)&&isUnusedEnemQuestion(q))
      :bank.filter(q=>(level==='Todas'||q.dificuldade===level)&&(category==='Todas'||q.categoria===category));
    if(pool.length<count){
      const available=pool.length;
      if(!available){say('Não há perguntas inéditas para essa combinação. Tente outra categoria ou dificuldade.','bad');return false;}
      say(`Só encontrei ${available} perguntas nessa combinação. Vou montar uma rodada com todas elas!`);
      count=available;
      document.querySelectorAll('[data-count]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.count)===count));
    }
    round=pickQuestionRound(pool,count,category==='Todas');
    return round.length>0;
  }
  async function startGame(){els.start.disabled=true;els.start.querySelector('span').textContent='Preparando...';if(!bank.length){const ok=await loadBank();if(!ok){els.start.disabled=false;els.start.querySelector('span').textContent='Tentar novamente';return;}}els.start.disabled=false;els.start.querySelector('span').textContent='Começar desafio';if(!chooseRound())return;studyMode=false;index=0;correct=0;wrong=0;score=0;answered=false;gameActive=true;document.querySelectorAll('[data-level]').forEach(b=>b.disabled=true);setStudyControlsDisabled(true);updateStats();els.start.hidden=true;els.reset.hidden=false;showQuestion();if(level!=='ENEM'&&level!=='Insano')say(`Banco carregado: ${bank.length.toLocaleString('pt-BR')} perguntas. Vou tentar não rir cedo demais!`);}
  function chooseStudyRound(){
    const pool=getStudyPool();
    if(!pool.length){say('Não há perguntas relacionadas disponíveis nesse nível e categoria. Tente outro nível ou matéria.','bad');return false;}
    if(level==='ENEM'){
      const subjects=planSubjectRound(pool,count);
      if(!subjects.length){say('Não encontrei perguntas ENEM inéditas relacionadas a esses assuntos.','bad');return false;}
      round=subjects.map(categoria=>({categoria}));enemStage=1;return true;
    }
    round=pickQuestionRound(pool,Math.min(count,pool.length),els.category.value==='Todas');
    return round.length>0;
  }
  function setStudyControlsDisabled(disabled){
    els.studySearch.disabled=disabled;els.studyForm.querySelector('button').disabled=disabled;
    if(!els.studyPractice.hidden)els.studyPractice.disabled=disabled||!getStudyPool().length;
  }
  function startStudyRound(){
    if(gameActive||!studyMatches.length)return;
    if(!chooseStudyRound())return;
    studyMode=true;index=0;correct=0;wrong=0;score=0;answered=false;gameActive=true;
    document.querySelectorAll('[data-level]').forEach(button=>button.disabled=true);
    setStudyControlsDisabled(true);updateStats();els.start.hidden=true;els.reset.hidden=false;showQuestion();
  }
  function resetGame(){gameActive=false;studyMode=false;answered=false;round=[];index=0;correct=0;wrong=0;score=0;enemStage=1;document.querySelectorAll('[data-level]').forEach(b=>b.disabled=false);setStudyControlsDisabled(false);els.answers.replaceChildren();els.start.hidden=false;els.start.disabled=false;els.start.querySelector('span').textContent='Começar desafio';els.next.hidden=true;els.reset.hidden=true;els.number.textContent='00';els.total.textContent=`/ ${count}`;els.progressText.textContent='PRONTO PARA COMEÇAR';els.progress.style.width='0%';els.question.textContent='Clique em “Começar desafio” para receber sua primeira pergunta.';els.questionHint.textContent='Escolha uma alternativa. O pato está analisando cada movimento.';els.levelLabel.hidden=true;updateStats();say('Rodada reiniciada. Perguntas já vistas não serão repetidas.');}
  function updateLevelLabel(){els.levelLabel.hidden=level!=='ENEM';if(level==='ENEM')els.levelLabel.textContent=`ENEM · Nível ${enemStage}${enemStage>3?' · dificuldade máxima':''}`;}
  function showQuestion(){
    answered=false;els.next.hidden=true;els.answers.replaceChildren();let q=round[index],questionSaved=true,actualTier=null;
    if(level==='ENEM'){
      const desiredTier=Math.min(3,enemStage);
      const source=studyMode?studyMatches:bank;
      const candidates=source.filter(item=>item.dificuldade==='ENEM'&&item.categoria===q.categoria&&isUnusedEnemQuestion(item));
      const preferred=candidates.filter(item=>item.nivelEnem===desiredTier);
      const available=preferred.length?preferred:candidates;
      if(!available.length){
        console.error(`Não há questão ENEM inédita restante para ${q.categoria}.`);
        say(`Não restam questões ENEM inéditas de ${q.categoria}. Escolha outra matéria; não vou repetir perguntas.`,'bad');
        els.question.textContent='Matéria esgotada';els.questionHint.textContent='Inicie outra rodada ou escolha uma matéria com perguntas inéditas.';
        gameActive=false;document.querySelectorAll('[data-level]').forEach(b=>b.disabled=false);els.start.hidden=false;els.start.querySelector('span').textContent='Jogar novamente';
        return;
      }
      q=available[Math.floor(Math.random()*available.length)];
      actualTier=q.nivelEnem;questionSaved=rememberEnemQuestion(q);round[index]=q;
    }else if(level==='Insano'){
      questionSaved=rememberEnemQuestion(q);
    }
    els.question.textContent=q.pergunta;
    const tierNotice=level==='ENEM'&&actualTier!==Math.min(3,enemStage)?` As inéditas do nível ${Math.min(3,enemStage)} desta matéria acabaram; esta questão é do nível ${actualTier}.`:'';
    const baseHint=level==='ENEM'?`Questão original no estilo ENEM. Acerte para avançar o nível; erre e a progressão volta ao início.${tierNotice}`:'Escolha uma alternativa. Depois o pato vai dar seu veredito, e provavelmente uma piscadinha de superioridade.';
    els.questionHint.textContent=studyMode?`${baseHint} Treino personalizado: ${els.studySearch.value.trim()}.`:baseHint;
    els.number.textContent=String(index+1).padStart(2,'0');els.total.textContent=`/ ${round.length}`;els.progressText.textContent=`${index} DE ${round.length} RESPONDIDAS`;els.progress.style.width=`${index/round.length*100}%`;updateLevelLabel();
    q.opcoes.forEach((option,i)=>{const b=document.createElement('button');b.type='button';b.className='answer-btn';const letter=document.createElement('span');letter.className='answer-letter';letter.textContent=String.fromCharCode(65+i);const text=document.createElement('span');text.textContent=option;b.append(letter,text);b.addEventListener('click',()=>checkAnswer(i,b));els.answers.append(b);});
    say(studyMode?`Treino personalizado sobre “${els.studySearch.value.trim()}”. ${level==='ENEM'?`Questão ENEM nível ${enemStage}.`:''}`:level==='ENEM'?`Questão ENEM nível ${enemStage}${enemStage>3?' (dificuldade máxima)':''}. A matéria de hoje é ${q.categoria}.${tierNotice}`:'Valendo! Pense antes de clicar. Sua fama está em jogo.');
    if(!questionSaved)say('Não consegui salvar o histórico ENEM/Insano no navegador; esta aba ainda evitará repetir as perguntas.','bad');
  }
  function checkAnswer(choice,chosen){if(answered)return;answered=true;const q=round[index];[...els.answers.children].forEach((b,i)=>{b.disabled=true;if(i===q.correta)b.classList.add('correct');});if(choice===q.correta){correct++;const pts=level==='ENEM'?20*enemStage:level==='Fácil'?10:level==='Difícil'?30:level==='Insano'?40:20;score+=pts;if(level==='ENEM')enemStage++;say(`${praise[Math.floor(Math.random()*praise.length)]} ${q.explicacao||''}${level==='ENEM'?` Nível aumentado para ${enemStage}${enemStage>3?' (dificuldade máxima).':'.'}`:''}`,'good');els.questionHint.textContent=`Resposta correta! +${pts} pontos.${level==='ENEM'?` Nível aumentado para ${enemStage}${enemStage>3?' — dificuldade máxima das questões.':'.'}`:' O pato está tentando não demonstrar orgulho.'}`;}else{wrong++;chosen.classList.add('wrong');if(level==='ENEM')enemStage=1;say(`${roast[Math.floor(Math.random()*roast.length)]} A resposta certa era: ${q.opcoes[q.correta]}. ${q.explicacao||''}${level==='ENEM'?' Progressão reiniciada no nível 1.':''}`,'bad');els.questionHint.textContent=`Resposta errada! A alternativa correta está destacada em verde.${level==='ENEM'?' O nível voltou ao início.':''}`;}updateLevelLabel();updateStats();els.progressText.textContent=`${index+1} DE ${round.length} RESPONDIDAS`;els.progress.style.width=`${(index+1)/round.length*100}%`;els.next.hidden=false;els.next.querySelector('span').textContent=index===round.length-1?'Ver resultado':'Próxima pergunta';}
  function updateStats(){els.correct.textContent=correct;els.wrong.textContent=wrong;els.score.textContent=score;els.scoreLabel.textContent=`Pontuação: ${score}`;els.best.textContent=best;}
  function nextQuestion(){if(!answered)return;index++;if(index<round.length)showQuestion();else finishGame();}
  function finishGame(){
    gameActive=false;document.querySelectorAll('[data-level]').forEach(b=>b.disabled=false);
    els.progress.style.width='100%';els.progressText.textContent='DESAFIO CONCLUÍDO';els.number.textContent=String(round.length).padStart(2,'0');
    els.question.textContent='Fim do desafio! 🏆';els.questionHint.textContent=`Você acertou ${correct} de ${round.length} perguntas e fez ${score} pontos.`;
    els.answers.replaceChildren();els.next.hidden=true;els.start.hidden=false;els.start.querySelector('span').textContent='Jogar novamente';
    if(score>best){best=score;localStorage.setItem('patoGPTBest',String(best));}
    ranking.push({score,correct,total:round.length,level,date:new Date().toLocaleDateString('pt-BR')});ranking.sort((a,b)=>b.score-a.score);ranking=ranking.slice(0,5);
    localStorage.setItem('patoGPTRanking',JSON.stringify(ranking));updateStats();
    const pct=correct/round.length;
    if(pct===1)say('ABSURDO! Você acertou tudo. Não conte para os outros que eu reconheci seu talento. 🏆','good');
    else if(pct>=.7)say('Mandou muito bem! A maioria das minhas piadas teve que ser suspensa por falta de alvo. Por enquanto.','good');
    else if(pct>=.4)say('Resultado confuso: não foi desastre, mas também não foi diploma. Treine mais antes de pedir aplausos.','neutral');
    else say('Que massacre do conhecimento! Até minhas penas ficaram constrangidas alheias a você. Estude bastante e volte preparado!','bad');
    studyMode=false;setStudyControlsDisabled(false);
  }
  function showDialog(title,html){els.dialogTitle.textContent=title;els.dialogContent.innerHTML=html;els.dialog.showModal();}
  document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{if(gameActive)return;level=b.dataset.level;enemStage=1;document.querySelectorAll('[data-level]').forEach(x=>x.classList.toggle('selected',x===b));updateStudyPracticeAvailability();}));
  document.querySelectorAll('[data-count]').forEach(b=>b.addEventListener('click',()=>{count=Number(b.dataset.count);document.querySelectorAll('[data-count]').forEach(x=>x.classList.toggle('selected',x===b));updateStudyPracticeAvailability();}));
  els.category.addEventListener('change',updateStudyPracticeAvailability);els.studyForm.addEventListener('submit',runStudySearch);els.studyPractice.addEventListener('click',startStudyRound);
  els.start.addEventListener('click',startGame);els.next.addEventListener('click',nextQuestion);els.reset.addEventListener('click',resetGame);$('closeDialog').addEventListener('click',()=>els.dialog.close());$('rankingBtn').addEventListener('click',()=>{const rows=ranking.length?ranking.map((r,i)=>`<div class="rank-row"><span>${['🥇','🥈','🥉','4º','5º'][i]} ${r.date} · ${r.correct}/${r.total} acertos (${r.level})</span><b>${r.score} pts</b></div>`).join(''):'Você ainda não tem partidas registradas. Jogue uma rodada para aparecer aqui!';showDialog('🏆 Seu ranking',rows);});$('aboutBtn').addEventListener('click',()=>showDialog('🦆 Sobre o PatoGPT','<p>O jogo oferece 1.000 questões originais e não oficiais no estilo ENEM e mais 1.000 questões exclusivas no modo Insano, distribuídas entre 14 matérias.</p><p>Use a busca para informar os assuntos da prova: o PatoGPT monta um roteiro com questões e explicações relacionadas e permite iniciar uma rodada personalizada. Também é possível escolher um nível e uma categoria. No ENEM, as perguntas inéditas alternam entre matérias e não se repetem entre rodadas ou recargas neste navegador; cada acerto aumenta o nível sem limite numérico, e um erro reinicia a progressão. O nível Insano vale 40 pontos e combina suas 1.000 questões exclusivas com perguntas ENEM de dificuldade máxima.</p><p><b>Importante:</b> o histórico ENEM/Insano fica salvo neste navegador até que as questões disponíveis se esgotem. As perguntas são originais e parcialmente geradas a partir de modelos locais; o jogo não precisa de API, cadastro ou chave de serviço.</p>'));
  loadBank();
})();