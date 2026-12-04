package com.sisdis.forca.dominio;

import java.util.List;

public record ResumoSala(String id, String nome, List<String> jogadores, boolean cheia) {
}
