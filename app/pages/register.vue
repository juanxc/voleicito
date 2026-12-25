<template>
  <div class="page register-page">
    <header class="register-header">
      <h2>Registro de Lugar</h2>
      <p class="lead">
        Registra los datos del lugar donde se juega voley, indicar los datos
        exactos para evitar confusiones :).
      </p>
    </header>
    <form class="register-form">
      <div class="form-field">
        <label for="txtNombre">Como se llama?</label>
        <input
          id="txtNombre"
          type="text"
          placeholder="Lugar"
        />
      </div>
      <div class="form-field">
        <label for="txtDonde">Donde queda?</label>
        <input
          id="txtDonde"
          type="text"
          placeholder="Dirección"
        />
      </div>
      <div class="form-field">
        <label for="sltHoraDesde">A que hora?</label>
        <div class="time-row">
          <label for="sltHoraDesde">Desde:</label>
          <select id="sltHoraDesde"></select>
          <label for="sltHoraHasta">Hasta:</label>
          <select id="sltHoraHasta"></select>
        </div>
      </div>
      <button type="submit" class="btn btn-block">
        Guardar
      </button>
    </form>
  </div>
</template>

<script>
export default {
  name: 'Registro',
  data() {
    return {
      errors: []
    }
  }
}
</script>
