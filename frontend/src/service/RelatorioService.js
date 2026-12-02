import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const NOMES_MESES = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function obterRotulo(item, agrupamento) {
  if (agrupamento === "ano") {
    return String(item.ano);
  }

  if (agrupamento === "dia") {
    return String(item.dia);
  }

  return NOMES_MESES[Number(item.mes) - 1];
}

function calcularIntervaloEscala(maiorValor) {
  const intervaloIdeal = Math.max(maiorValor / 5, 1);

  const magnitude = Math.pow(10, Math.floor(Math.log10(intervaloIdeal)));

  const valorNormalizado = intervaloIdeal / magnitude;

  if (valorNormalizado <= 1) return magnitude;
  if (valorNormalizado <= 2) return 2 * magnitude;
  if (valorNormalizado <= 5) return 5 * magnitude;

  return 10 * magnitude;
}

function desenharGraficoLinha(
  pdf,
  titulo,
  dados,
  agrupamento,
  obterSeries,
  posicaoY,
) {
  const largura = 170;
  const altura = 65;

  const x = 20;
  const y = posicaoY;

  pdf.setFontSize(14);
  pdf.setFont("helvetica", "bold");
  pdf.setTextColor(40, 40, 40);

  pdf.text(titulo, x, y);

  if (!dados || dados.length === 0) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
    pdf.setTextColor(110, 110, 110);

    pdf.text(
      "Nenhum chamado encontrado para os filtros selecionados.",
      x,
      y + 15,
    );

    return;
  }

  const graficoX = x + 12;
  const graficoY = y + 10;
  const graficoLargura = largura - 18;
  const graficoAltura = altura - 18;

  const valores = dados.flatMap((item) =>
    obterSeries(item).map((serie) => Number(serie.valor) || 0),
  );

  const maiorValor = Math.max(...valores, 1);

  const intervalo = calcularIntervaloEscala(maiorValor);

  const maxEscala = Math.ceil(maiorValor / intervalo) * intervalo;

  const quantidadePontos = dados.length;

  const distanciaX =
    quantidadePontos > 1 ? graficoLargura / (quantidadePontos - 1) : 0;

  function obterPosicaoX(indice) {
    if (quantidadePontos === 1) {
      return graficoX + graficoLargura / 2;
    }

    return graficoX + distanciaX * indice;
  }

  // Grade horizontal e eixo Y
  for (let valor = 0; valor <= maxEscala; valor += intervalo) {
    const linhaY =
      graficoY + graficoAltura - (valor / maxEscala) * graficoAltura;

    pdf.setDrawColor(230, 230, 230);
    pdf.setLineWidth(0.25);

    pdf.line(graficoX, linhaY, graficoX + graficoLargura, linhaY);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(110, 110, 110);

    pdf.text(String(valor), graficoX - 6, linhaY + 2, {
      align: "right",
    });
  }

  // Eixos
  pdf.setDrawColor(160, 160, 160);
  pdf.setLineWidth(0.5);

  pdf.line(graficoX, graficoY, graficoX, graficoY + graficoAltura);

  pdf.line(
    graficoX,
    graficoY + graficoAltura,
    graficoX + graficoLargura,
    graficoY + graficoAltura,
  );

  const series = obterSeries(dados[0]);

  // Linhas e pontos
  series.forEach((serieBase, indiceSerie) => {
    const pontos = dados.map((item, indice) => {
      const serie = obterSeries(item)[indiceSerie];

      const valor = Number(serie?.valor) || 0;

      return {
        x: obterPosicaoX(indice),
        y: graficoY + graficoAltura - (valor / maxEscala) * graficoAltura,
      };
    });

    pdf.setDrawColor(serieBase.r, serieBase.g, serieBase.b);

    pdf.setLineWidth(1.2);
    pdf.setLineCap("round");
    pdf.setLineJoin("round");

    const suavizacao = 0.65;

    for (let i = 1; i < pontos.length; i++) {
      const anterior = pontos[i - 1];
      const atual = pontos[i];

      const dx = atual.x - anterior.x;
      const dy = atual.y - anterior.y;

      pdf.lines(
        [
          [
            dx / 3,
            (dy / 3) * (1 - suavizacao),
            (dx * 2) / 3,
            dy - (dy / 3) * (1 - suavizacao),
            dx,
            dy,
          ],
        ],
        anterior.x,
        anterior.y,
        [1, 1],
        "S",
        false,
      );
    }

    pontos.forEach((ponto) => {
      pdf.setFillColor(serieBase.r, serieBase.g, serieBase.b);

      pdf.circle(ponto.x, ponto.y, 1.0, "F");
    });
  });

  // Rótulos do eixo X
  const intervaloRotulos = Math.max(1, Math.ceil(quantidadePontos / 16));

  dados.forEach((item, indice) => {
    const ultimoIndice = quantidadePontos - 1;

    if (
      indice !== ultimoIndice &&
      (indice % intervaloRotulos !== 0 ||
        (intervaloRotulos > 1 && ultimoIndice - indice < intervaloRotulos))
    ) {
      return;
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7);
    pdf.setTextColor(80, 80, 80);

    pdf.text(
      String(obterRotulo(item, agrupamento)),
      obterPosicaoX(indice),
      graficoY + graficoAltura + 8,
      { align: "center" },
    );
  });

  // Legenda
  const legendaY = graficoY + graficoAltura + 18;

  series.forEach((serie, indice) => {
    const legendaX = graficoX + indice * 45;

    pdf.setFillColor(serie.r, serie.g, serie.b);

    pdf.circle(legendaX, legendaY - 1, 1.8, "F");

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(60, 60, 60);

    pdf.text(serie.nome, legendaX + 4, legendaY + 2);
  });
}

export function gerarRelatorioPDF({
  periodo,
  setorNome = "Todos os setores",
  indicadores,
  indicadoresMecanicos = [],
  dadosEvolucao = [],
  agrupamento = "mes",
}) {
  const pdf = new jsPDF();

  pdf.setProperties({
    title: "Relatório de chamados de manutenção",
    subject: `Relatório de chamados - ${periodo}`,
    author: "Manutenção Vulcabras",
  });

  // Cabeçalho
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.setTextColor(0, 0, 0);

  pdf.text("Relatório de chamados de manutenção", 20, 22);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);
  pdf.setTextColor(90, 90, 90);

  pdf.text(`Período: ${periodo}`, 20, 31);

  const linhasSetor = pdf.splitTextToSize(`Setor: ${setorNome}`, 170);

  pdf.text(linhasSetor, 20, 38);

  const deslocamento = (linhasSetor.length - 1) * 5;

  // Resumo
  pdf.setTextColor(0, 0, 0);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);

  pdf.text("Resumo", 20, 50 + deslocamento);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(11);

  pdf.text(
    `Total de chamados: ${indicadores.totalChamados}`,
    20,
    60 + deslocamento,
  );

  pdf.text(
    `Chamados de máquina: ${indicadores.chamadosMaquina}`,
    20,
    68 + deslocamento,
  );

  pdf.text(
    `Chamados prediais: ${indicadores.chamadosPredial}`,
    20,
    76 + deslocamento,
  );

  // Gráfico de chamados totais
  desenharGraficoLinha(
    pdf,
    "Total de chamados",
    dadosEvolucao,
    agrupamento,
    (item) => [
      {
        nome: "Total",
        valor: item.totalChamados,
        r: 21,
        g: 94,
        b: 239,
      },
    ],
    95 + deslocamento,
  );

  // Gráfico de chamados por tipo
  desenharGraficoLinha(
    pdf,
    "Chamados por tipo",
    dadosEvolucao,
    agrupamento,
    (item) => [
      {
        nome: "Máquina",
        valor: item.chamadosMaquina,
        r: 16,
        g: 185,
        b: 129,
      },
      {
        nome: "Predial",
        valor: item.chamadosPredial,
        r: 245,
        g: 158,
        b: 11,
      },
    ],
    180 + deslocamento,
  );

  // Segunda página
  pdf.addPage();

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.setTextColor(0, 0, 0);

  pdf.text("Chamados por mecânico", 20, 22);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10);
  pdf.setTextColor(90, 90, 90);

  pdf.text(`Período: ${periodo}`, 20, 30);
  pdf.text(linhasSetor, 20, 37);

  const mecanicosComChamados = indicadoresMecanicos.filter(
    (mecanico) => mecanico.totalChamados > 0,
  );

  if (mecanicosComChamados.length === 0) {
    pdf.text("Nenhum chamado por mecânico encontrado.", 20, 50 + deslocamento);
  } else {
    autoTable(pdf, {
      startY: 45 + deslocamento,

      head: [["Mecânico", "Máquina", "Predial", "Total"]],

      body: mecanicosComChamados.map((mecanico) => [
        mecanico.nome,
        mecanico.chamadosMaquina,
        mecanico.chamadosPredial,
        mecanico.totalChamados,
      ]),

      styles: {
        fontSize: 10,
        cellPadding: 4,
      },

      headStyles: {
        fontStyle: "bold",
        fillColor: [21, 94, 239],
      },

      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
    });
  }

  // Numeração das páginas
  const totalPaginas = pdf.getNumberOfPages();

  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    pdf.setPage(pagina);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(130, 130, 130);

    pdf.text(`Página ${pagina} de ${totalPaginas}`, 190, 287, {
      align: "right",
    });
  }

  // Nome do arquivo
  const periodoArquivo = periodo
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  pdf.save(`relatorio-chamados-${periodoArquivo}.pdf`);
}
