"use client";

/** Copia o horário de domingo para os outros dias. Só preenche: quem grava é o botão de salvar. */
export function RepetirHorario() {
  return (
    <button type="button" className="botao claro" onClick={(e) => {
      const form = e.currentTarget.form!;
      for (const parte of ["abre", "fecha"]) {
        const [primeiro, ...outros] = form.querySelectorAll<HTMLSelectElement>(`select[name^="${parte}_"]`);
        for (const o of outros) o.value = primeiro!.value;
      }
      form.querySelector("select")!.dispatchEvent(new Event("change", { bubbles: true }));
    }}>Usar o horário de domingo em todos os dias</button>
  );
}
