package br.com.matheus.manutencao.dto;

public record IndicadorAnualDTO(
        Integer ano,
        Long totalChamados,
        Long chamadosMaquina,
        Long chamadosPredial
) {
}