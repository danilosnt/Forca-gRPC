package com.sisdis.forca.dominio;

import java.util.List;

public record VisaoSala(
        String id,
        String nome,
        String fase,
        String papel,
        List<Pontuacao> placar,
        Rodada rodada) {

    public record Pontuacao(String apelido, String papel, int pontos) {
    }

    public record LetraTentada(String letra, boolean acertou) {
    }

    public record Rodada(
            List<String> mascara,
            String dica,
            List<LetraTentada> letras,
            int erros,
            int maxErros,
            String resultado,
            String palavra) {
    }
}
