package com.sisdis.forca.dominio;

import java.util.List;

public interface ClienteRemoto {
    void lobbyAtualizado(List<ResumoSala> salas);

    void salaAtualizada(VisaoSala sala);

    void aviso(String mensagem);
}
