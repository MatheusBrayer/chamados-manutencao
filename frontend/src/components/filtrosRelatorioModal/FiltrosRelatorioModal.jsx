import { useEffect, useState } from "react";
import { buscarSetores } from "../../service/SetorService";

import "./FiltrosRelatorioModal.css";

const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const ANO_INICIAL = 2025;

const ANOS = Array.from(
  { length: new Date().getFullYear() - ANO_INICIAL + 1 },
  (_, indice) => ANO_INICIAL + indice,
).reverse();

function FiltrosRelatorioModal({ onFechar, onGerar, gerando = false }) {
  const [ano, definirAno] = useState("");
  const [mes, definirMes] = useState("");
  const [setorId, definirSetorId] = useState("");

  const [setores, definirSetores] = useState([]);
  const [carregando, definirCarregando] = useState(true);
  const [erro, definirErro] = useState("");

  useEffect(() => {
    async function carregarSetores() {
      try {
        const dados = await buscarSetores();

        definirSetores(dados);
      } catch (erroRequisicao) {
        definirErro(erroRequisicao.message);
      } finally {
        definirCarregando(false);
      }
    }

    carregarSetores();
  }, []);

  function alterarAno(evento) {
    const valor = evento.target.value;

    definirAno(valor);

    if (!valor) {
      definirMes("");
    }
  }

  function limparFiltros() {
    definirAno("");
    definirMes("");
    definirSetorId("");
  }

  function gerarRelatorio(evento) {
    evento.preventDefault();

    const setorSelecionado = setores.find(
      (setor) => String(setor.id) === setorId,
    );

    onGerar({
      ano: ano ? Number(ano) : null,
      mes: mes ? Number(mes) : null,
      setorId: setorId ? Number(setorId) : null,
      setorNome: setorSelecionado?.nome || "Todos os setores",
    });
  }

  return (
    <div className="overlay-relatorio">
      <section
        className="modal-relatorio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-relatorio"
      >
        <div className="cabecalho-modal-relatorio">
          <h2 id="titulo-modal-relatorio">Gerar relatório</h2>

          <button
            type="button"
            className="fechar-modal-relatorio"
            onClick={onFechar}
            disabled={gerando}
            aria-label="Fechar modal"
          >
            ×
          </button>
        </div>

        <p className="descricao-modal-relatorio">
          Selecione os filtros para gerar o relatório de manutenção em PDF.
        </p>

        <form onSubmit={gerarRelatorio}>
          <div className="campos-modal-relatorio">
            <div className="campo-modal-relatorio">
              <label htmlFor="ano-relatorio">Ano</label>

              <select
                id="ano-relatorio"
                value={ano}
                onChange={alterarAno}
                disabled={gerando}
              >
                <option value="">Todos os anos</option>

                {ANOS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="campo-modal-relatorio">
              <label htmlFor="mes-relatorio">Mês</label>

              <select
                id="mes-relatorio"
                value={mes}
                onChange={(evento) => definirMes(evento.target.value)}
                disabled={!ano || gerando}
              >
                <option value="">Todos os meses</option>

                {NOMES_MESES.map((nome, indice) => (
                  <option key={indice + 1} value={indice + 1}>
                    {nome}
                  </option>
                ))}
              </select>

              {!ano && <small>Selecione um ano para filtrar por mês.</small>}
            </div>

            <div className="campo-modal-relatorio">
              <label htmlFor="setor-relatorio">Setor</label>

              <select
                id="setor-relatorio"
                value={setorId}
                onChange={(evento) => definirSetorId(evento.target.value)}
                disabled={carregando || gerando || !!erro}
              >
                <option value="">
                  {carregando ? "Carregando setores..." : "Todos os setores"}
                </option>

                {setores.map((setor) => (
                  <option key={setor.id} value={setor.id}>
                    {setor.nome}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {erro && (
            <p className="erro-modal-relatorio" role="alert">
              {erro}
            </p>
          )}

          <div className="acoes-modal-relatorio">
            <button
              type="button"
              className="botao-limpar-relatorio"
              onClick={limparFiltros}
              disabled={gerando}
            >
              Limpar filtros
            </button>

            <button
              type="button"
              className="botao-cancelar-relatorio"
              onClick={onFechar}
              disabled={gerando}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="botao-gerar-relatorio"
              disabled={carregando || gerando || !!erro}
            >
              {gerando ? "Gerando..." : "Gerar PDF"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default FiltrosRelatorioModal;
