// All user-facing text, in neutral Latin American Spanish with informal "tú".
// A future language adds a sibling file of type `Messages` (see ./index.ts).
// Not `as const`: values stay `string`/functions so another language can satisfy the same type.

export const es = {
  meta: {
    description: "Encuestas divertidas para la oficina",
  },

  common: {
    loading: "Cargando…",
    cancel: "Cancelar",
    moveUp: "Subir",
    moveDown: "Bajar",
  },

  home: {
    tagline: "Encuestas divertidas para la oficina. ¿Tienes un enlace de encuesta? Ábrelo para votar.",
    admin: "Administración →",
  },

  vote: {
    emailLabel: "Tu correo del trabajo",
    emailHint: "Solo lo usamos para que cada persona vote una vez. Nadie ve lo que elegiste.",
    start: "Comenzar",
    checking: "Comprobando…",
    progress: (i: number, n: number) => `${i} de ${n}`,
    progressLabel: (i: number, n: number) => `Pregunta ${i} de ${n}`,
    back: "← Anterior",
    submitting: "Enviando…",
    retry: "Reintentar",
    thanks: "¡Gracias por tu participación!",
    closed: "La votación está cerrada.",
  },

  results: {
    loading: "Cargando resultados…",
    votes: (n: number) => (n === 1 ? "1 voto" : `${n} votos`),
    live: "se actualiza en vivo",
  },

  // TV presentation (admin) and the phones' waiting screen.
  presentation: {
    votes: (n: number) => (n === 1 ? "1 voto" : `${n} votos`),
    start: "Presiona → para comenzar",
    question: (i: number, n: number) => `Pregunta ${i} de ${n}`,
    noVotes: "Todavía no hay votos",
    winnersTitle: "Los ganadores",
    keysHint: "← → para moverte · F pantalla completa",
    watchScreen: "Mira la pantalla 📺",
    watchScreenHint: "Los resultados aparecerán aquí al final.",
  },

  status: {
    draft: "Borrador",
    open: "Abierta",
    closed: "Cerrada",
    archived: "Archivada",
  },

  admin: {
    nav: {
      surveys: "Encuestas",
      voters: "Lista de votantes",
      signOut: "Cerrar sesión",
    },
    login: {
      title: "Administración de votebox",
      password: "Contraseña",
      submit: "Entrar",
    },
    surveys: {
      title: "Encuestas",
      new: "+ Nueva encuesta",
      empty: "Todavía no hay encuestas. Crea una con “Nueva encuesta”.",
    },
    survey: {
      theme: "Tema:",
      votingLink: "Enlace para votar",
      resultsLink: "Enlace de resultados",
      copyLink: "Copiar enlace",
      copied: "¡Copiado!",
      copyFallback: "Selecciona el enlace y cópialo con Ctrl+C.",
      draftLinkNote: "Este enlace funcionará cuando abras la votación.",
      privateResultsNote: "Los demás podrán verla cuando hagas públicos los resultados.",
      openVoting: "Abrir votación",
      closeVoting: "Cerrar votación",
      reopenVoting: "Reabrir votación",
      archive: "Archivar",
      unarchive: "Desarchivar",
      makePublic: "Hacer públicos los resultados",
      hideResults: "Ocultar resultados",
      openResults: "Abrir página de resultados ↗",
      previewResults: "Vista previa de resultados ↗",
      edit: "Editar preguntas",
      present: "Presentar en pantalla ↗",
      presentingNow: "Presentación en curso: los teléfonos muestran «Mira la pantalla» hasta llegar a los ganadores.",
      endPresentation: "Terminar presentación",
      delete: "Eliminar encuesta",
      confirmDelete: (title: string, votes: number) =>
        `¿Eliminar "${title}" y ${votes === 1 ? "su voto" : `sus ${votes} votos`}? Esto no se puede deshacer.`,
      draftHint: "Borrador: los votantes todavía no la ven. Usa “Abrir votación” cuando las preguntas estén listas.",
      results: "Resultados",
      voted: (n: number) => `Ya votaron (${n})`,
      votedHint: "Quién votó, nunca qué eligió. Reinicia un voto si alguien usó el correo de otra persona.",
      reset: "Reiniciar",
      confirmReset: (email: string) => `¿Borrar el voto de ${email}? Podrá volver a votar.`,
      noVotes: "Todavía no hay votos.",
      notVoted: (n: number) => `Sin votar todavía (${n})`,
    },
    editor: {
      newTitle: "Nueva encuesta",
      editTitle: "Editar encuesta",
      lockedBanner:
        "Esta encuesta ya tiene votos, así que no se pueden agregar ni quitar preguntas u opciones (eso rompería los resultados). Todavía puedes corregir textos y cambiar el orden.",
      title: "Título",
      titlePlaceholder: "Premios de la Oficina 2026",
      link: "Enlace",
      slugPlaceholder: "premios-oficina",
      linkWarning: "Si lo cambias, dejarán de funcionar los enlaces que ya compartiste.",
      description: "Descripción (opcional)",
      descriptionPlaceholder: "Se muestra a los votantes debajo del título.",
      closingMessage: "Mensaje final (opcional)",
      closingMessageHint: "Se muestra debajo de «¡Gracias por tu participación!» al terminar de votar.",
      closingMessagePlaceholder: "¡Los resultados se revelan en la fiesta!",
      charCount: (n: number, max: number) => `${n}/${max}`,
      theme: "Tema",
      themeHint: "Cambia los colores y tipografías que ven los votantes y la página de resultados. Se puede cambiar en cualquier momento.",
      questions: "Preguntas",
      questionPlaceholder: "¿Quién toma más café?",
      questionDescriptionPlaceholder: "Descripción (opcional): se muestra debajo de la pregunta, en letra normal.",
      deleteQuestion: "Eliminar pregunta",
      optionPlaceholder: (n: number) => `Opción ${n}`,
      deleteOption: "Eliminar opción",
      addOption: "+ Agregar opción",
      fillPeople: (n: number) => `Rellenar con personas (${n})`,
      fillPeopleHint: "Usa los nombres de la lista de votantes como opciones",
      sameOptions: "Mismas opciones que la pregunta anterior",
      addQuestion: "+ Agregar pregunta",
      create: "Crear encuesta",
      save: "Guardar cambios",
      saving: "Guardando…",
    },
    voters: {
      title: "Lista de votantes",
      subtitle: "Solo estos correos pueden votar, en todas las encuestas.",
      add: "Agregar votantes",
      placeholder: "ana@empresa.com, Ana\nmark@empresa.com, Mark\nallan@empresa.com",
      hint: "Uno por línea: el correo y, si quieres, una coma y el nombre. También puedes pegar desde una hoja de cálculo.",
      import: "Importar",
      added: (n: number) => (n === 1 ? "Se agregó 1 votante nuevo." : `Se agregaron ${n} votantes nuevos.`),
      skipped: (lines: string) => `Se omitieron por no ser válidos: ${lines}`,
      count: (n: number) => (n === 1 ? "1 votante" : `${n} votantes`),
      remove: "Quitar",
      confirmRemove: (email: string) => `¿Quitar a ${email} de la lista de votantes?`,
    },
  },

  errors: {
    surveyNotFound: "No se encontró la encuesta.",
    surveyNotOpen: "Esta encuesta no está abierta para votar.",
    enterEmail: "Escribe tu correo.",
    notOnList: "Ese correo no está en la lista de votantes. Usa tu correo del trabajo.",
    answerAll: "Responde todas las preguntas.",
    alreadyVoted: "Este correo ya votó. Si no fuiste tú, pide al organizador que reinicie el voto.",
    tooManyLoginAttempts: "Demasiados intentos. Vuelve a intentarlo en 15 minutos.",
    wrongPassword: "Contraseña incorrecta.",
    apiNotFound: "No encontrado",
    network: "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.",
    editor: {
      titleRequired: "La encuesta necesita un título.",
      slugInvalid: "El enlace solo puede tener letras minúsculas, números y guiones.",
      noQuestions: "Agrega al menos una pregunta.",
      questionEmpty: (i: number) => `La pregunta ${i} está vacía.`,
      optionEmpty: (i: number) => `La pregunta ${i} tiene una opción vacía.`,
      tooFewOptions: (i: number) => `La pregunta ${i} necesita al menos dos opciones.`,
      duplicateOption: (i: number) => `La pregunta ${i} tiene la misma opción dos veces.`,
      themeInvalid: "Elige un tema válido.",
      closingMessageTooLong: (max: number) => `El mensaje final no puede tener más de ${max} caracteres.`,
      questionDescriptionTooLong: (i: number, max: number) =>
        `La descripción de la pregunta ${i} no puede tener más de ${max} caracteres.`,
      slugTaken: (slug: string) => `El enlace "${slug}" ya lo usa otra encuesta.`,
      changedElsewhere: "La encuesta cambió en otra pestaña o ventana. Recarga la página.",
      lockedQuestions:
        "Esta encuesta ya tiene votos, así que no se pueden agregar ni quitar preguntas. Todavía puedes editar textos y cambiar el orden.",
      lockedOptions:
        "Esta encuesta ya tiene votos, así que no se pueden agregar ni quitar opciones. Todavía puedes editar textos y cambiar el orden.",
    },
  },

  // Browser validation bubbles (otherwise shown in the browser's own language).
  validation: {
    emailMissing: "Escribe tu correo del trabajo.",
    emailInvalid: "Escribe un correo válido, por ejemplo ana@empresa.com.",
    passwordMissing: "Escribe la contraseña.",
    votersMissing: "Pega al menos un correo.",
  },

  notFound: {
    title: "No encontramos esta página",
    body: "Puede que el enlace esté mal escrito o que la encuesta ya no exista.",
    home: "Ir al inicio",
  },

  errorPage: {
    title: "Algo salió mal",
    body: "Ocurrió un error inesperado. Inténtalo de nuevo.",
    retry: "Reintentar",
  },
};
