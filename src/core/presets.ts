import { OdeConfig } from './odeSolvers';

export interface ProblemPreset {
  id: string;
  code: string;
  title: string;
  domain: string;
  summary: string;
  realWorldWhy: string;
  equationDisplay: string;
  exactDisplay: string;
  unitsX: string;
  unitsY: string;
  config: OdeConfig;
  informeSingleStepXf?: number;
}

export const PROBLEM_PRESETS: ProblemPreset[] = [
  {
    id: 'router-queue',
    code: 'CASO 01 // INFORME SEC. 5',
    title: 'Cola de Paquetes en un Router de Red',
    domain: 'Redes y Sistemas',
    summary:
      'A un router llegan 100 paquetes/s y cada segundo procesa el 40 % de los paquetes en cola. Inicialmente hay 50 paquetes en espera.',
    realWorldWhy:
      'Permite dimensionar buffers y predecir congestión en routers sin esperar a que el sistema alcance el estado estacionario (250 paquetes).',
    equationDisplay: 'dQ/dt = 100 - 0.4·Q',
    exactDisplay: 'Q(t) = 250 - 200·e^(-0.4t)',
    unitsX: 't (s)',
    unitsY: 'Q(t) (paquetes)',
    informeSingleStepXf: 1,
    config: {
      id: 'router-queue',
      indepVar: 't',
      depVar: 'Q',
      equationExpr: '100 - 0.4*Q',
      exactExpr: '250 - 200*exp(-0.4*t)',
      x0: 0,
      y0: 50,
      h: 1,
      xf: 10,
    },
  },
  {
    id: 'board-exp',
    code: 'CASO PIZARRA // y\' = y',
    title: 'Crecimiento Exponencial Puro (Ejemplo k₁..k₄)',
    domain: 'Ejemplo Didáctico',
    summary:
      'Ecuación y\' = f(t, y) = y con condición inicial y(0) = 1 y paso h = 0.2 (h/2 = 0.1). Produce k₁ = 1, k₂ = 1.1, k₃ = 1.11, k₄ = 1.222 y y₁ = 1.2214.',
    realWorldWhy:
      'Es el ejemplo clásico para verificar a mano cada pendiente porque evaluar f(t, y) = y consiste en tomar directamente la segunda coordenada.',
    equationDisplay: 'dy/dt = y',
    exactDisplay: 'y(t) = e^t',
    unitsX: 't',
    unitsY: 'y(t)',
    config: {
      id: 'board-exp',
      indepVar: 't',
      depVar: 'y',
      equationExpr: 'y',
      exactExpr: 'exp(t)',
      x0: 0,
      y0: 1,
      h: 0.2,
      xf: 1,
    },
  },
  {
    id: 'cpu-cooling',
    code: 'CASO 02 // TERMODINÁMICA DE HARDWARE',
    title: 'Enfriamiento Térmico de un Procesador (Ley de Newton)',
    domain: 'Hardware / Centros de Datos',
    summary:
      'Un procesador parte a 85 °C tras una carga intensa y se enfría en una sala a 22 °C con constante térmica k = 0.15 min⁻¹.',
    realWorldWhy:
      'Modela perfiles de disipación térmica para evitar throttling y diseñar curvas de ventilación.',
    equationDisplay: 'dT/dt = -0.15·(T - 22)',
    exactDisplay: 'T(t) = 22 + 63·e^(-0.15t)',
    unitsX: 't (min)',
    unitsY: 'T(t) (°C)',
    config: {
      id: 'cpu-cooling',
      indepVar: 't',
      depVar: 'T',
      equationExpr: '-0.15*(T - 22)',
      exactExpr: '22 + 63*exp(-0.15*t)',
      x0: 0,
      y0: 85,
      h: 1,
      xf: 20,
    },
  },
  {
    id: 'logistic-users',
    code: 'CASO 03 // CRECIMIENTO DE PLATAFORMA',
    title: 'Crecimiento Logístico de Usuarios Activos',
    domain: 'Ingeniería de Software / Escalabilidad',
    summary:
      'Una aplicación comienza con 50 usuarios concurrentes, tasa de adopción r = 0.5 y capacidad máxima de servidor K = 1000.',
    realWorldWhy:
      'Sirve para planificar autoescalado de instancias antes de que la curva logística cruce su punto de inflexión.',
    equationDisplay: 'dP/dt = 0.5·P·(1 - P/1000)',
    exactDisplay: 'P(t) = 1000 / (1 + 19·e^(-0.5t))',
    unitsX: 't (días)',
    unitsY: 'P(t) (usuarios)',
    config: {
      id: 'logistic-users',
      indepVar: 't',
      depVar: 'P',
      equationExpr: '0.5*P*(1 - P/1000)',
      exactExpr: '1000 / (1 + 19*exp(-0.5*t))',
      x0: 0,
      y0: 50,
      h: 1,
      xf: 15,
    },
  },
  {
    id: 'rc-circuit',
    code: 'CASO 04 // ELECTRÓNICA DIGITAL',
    title: 'Circuito RC con Señal de Entrada Sinusoidal',
    domain: 'Electrónica y Control',
    summary:
      'Respuesta de voltaje V(t) en un filtro RC excitado por una señal alterna 5·sin(t) partiendo desde descarga total V(0) = 0.',
    realWorldWhy:
      'Las señales externas variables oscilan rápido; Euler desfasa la amplitud mientras RK4 captura fielmente la fase y los picos.',
    equationDisplay: 'dV/dt = 5·sin(t) - V',
    exactDisplay: 'V(t) = 2.5·(sin(t) - cos(t) + e^(-t))',
    unitsX: 't (s)',
    unitsY: 'V(t) (Voltios)',
    config: {
      id: 'rc-circuit',
      indepVar: 't',
      depVar: 'V',
      equationExpr: '5*sin(t) - V',
      exactExpr: '2.5*(sin(t) - cos(t) + exp(-t))',
      x0: 0,
      y0: 0,
      h: 0.5,
      xf: 10,
    },
  },
  {
    id: 'non-closed-ode',
    code: 'CASO 05 // SIN SOLUCIÓN ANALÍTICA',
    title: 'Sistema Dinámico No Lineal No Integrable',
    domain: 'Justificación de Métodos Numéricos',
    summary:
      'Ecuación dy/dx = sin(x·y) + cos(x) con y(0) = 0.5. No posee solución elemental cerrada mediante técnicas algebraicas tradicionales.',
    realWorldWhy:
      'Demuestra por qué Runge-Kutta es indispensable en la práctica: permite simular sistemas complejos donde el cálculo simbólico falla.',
    equationDisplay: 'dy/dx = sin(x·y) + cos(x)',
    exactDisplay: 'No existe forma cerrada (se usa Referencia RK4 h fino)',
    unitsX: 'x',
    unitsY: 'y(x)',
    config: {
      id: 'non-closed-ode',
      indepVar: 'x',
      depVar: 'y',
      equationExpr: 'sin(x*y) + cos(x)',
      exactExpr: '',
      x0: 0,
      y0: 0.5,
      h: 0.25,
      xf: 6,
    },
  },
];

export interface CourseTopicScores {
  overall: number;
  precision: number;
  dynamic: number;
  autonomy: number;
}

export interface CourseTopicComparison {
  number: string;
  dateEx: string;
  dateEv: string;
  name: string;
  shortName: string;
  shortContrast: string;
  scores: CourseTopicScores;
  solvesWhat: string;
  requiresWhat: string;
  limitationForDynamicSystems: string;
  rkAdvantage: string;
  synergyWithRK: string;
}

export const COURSE_TOPICS: CourseTopicComparison[] = [
  {
    number: '01',
    dateEx: '27/10',
    dateEv: '29/10',
    name: 'Método de Newton (Interpolación)',
    shortName: '01 Newton (Interp.)',
    shortContrast: 'Solo une datos ya medidos; RK4 construye la trayectoria futura desde (x₀, y₀).',
    scores: { overall: 38, precision: 60, dynamic: 15, autonomy: 35 },
    solvesWhat: 'Construye un polinomio que pasa exactamente por una tabla discreta de puntos (xᵢ, yᵢ) ya conocidos.',
    requiresWhat: 'Contar previamente con mediciones o datos tabulados de la función.',
    limitationForDynamicSystems:
      'No puede predecir el futuro de un sistema si solo conocemos su tasa de cambio dy/dx = f(x, y) y una condición inicial.',
    rkAdvantage:
      'Runge-Kutta genera la trayectoria paso a paso desde una única condición inicial (x₀, y₀) usando solo la ley de cambio f(x, y).',
    synergyWithRK:
      'Una vez que RK4 calcula los nodos (xₙ, yₙ), la interpolación permite estimar valores entre dos pasos sin re-simular.',
  },
  {
    number: '02',
    dateEx: '03/11',
    dateEv: '05/11',
    name: 'Gauss, Gauss-Jordan y Descomposición LU',
    shortName: '02 Gauss / LU',
    shortContrast: 'Resuelve sistemas lineales estáticos Ax=b; RK4 integra sistemas dinámicos no lineales.',
    scores: { overall: 42, precision: 85, dynamic: 10, autonomy: 40 },
    solvesWhat: 'Resuelve sistemas de ecuaciones lineales algebraicas A·x = b en estado estacionario.',
    requiresWhat: 'Relaciones estrictamente lineales y un sistema estático independiente del tiempo.',
    limitationForDynamicSystems:
      'Los fenómenos reales evolucionan en el tiempo y suelen ser no lineales (como el crecimiento logístico o dy/dx = sin(xy) + cos(x)).',
    rkAdvantage:
      'RK4 resuelve directamente sistemas dinámicos continuos, lineales o no lineales, sin necesidad de linealizar ni invertir matrices.',
    synergyWithRK:
      'En métodos implícitos o sistemas grandes de EDO rígidas, cada paso puede requerir resolver sistemas lineales con LU.',
  },
  {
    number: '03',
    dateEx: '10/11',
    dateEv: '12/11',
    name: 'Regresión por Mínimos Cuadrados',
    shortName: '03 Mín. Cuadrados',
    shortContrast: 'Ajusta tendencias históricas empíricas; RK4 predice la evolución física real.',
    scores: { overall: 40, precision: 55, dynamic: 20, autonomy: 40 },
    solvesWhat: 'Ajusta una curva empírica (recta o polinomio) que minimiza el error cuadrático sobre datos históricos ruidosos.',
    requiresWhat: 'Un historial de observaciones previas; no incorpora leyes físicas ni tasas de cambio.',
    limitationForDynamicSystems:
      'Extrapolar una regresión fuera del rango observado suele fallar si cambia el régimen dinámico del sistema.',
    rkAdvantage:
      'RK4 integra el modelo mecanicista (ley física o de red) y predice la evolución futura respetando la dinámica real del sistema.',
    synergyWithRK:
      'La regresión puede estimar parámetros (como el 0.4 del router o k = 0.15 del CPU) que luego alimentan la EDO en RK4.',
  },
  {
    number: '04',
    dateEx: '17/11',
    dateEv: '19/11',
    name: 'Raíces de Ecuaciones (Newton-Raphson / Secante)',
    shortName: '04 Raphson / Secante',
    shortContrast: 'Halla un punto raíz f(x)=0 (y exige derivada en Raphson); RK4 traza toda la curva O(h⁴).',
    scores: { overall: 48, precision: 80, dynamic: 20, autonomy: 45 },
    solvesWhat: 'Encuentra un valor puntual x* donde una función algebraica cumple f(x*) = 0.',
    requiresWhat: 'Una ecuación estática; además Newton-Raphson exige la derivada analítica f\'(x).',
    limitationForDynamicSystems:
      'Halla puntos de equilibrio estáticos (por ejemplo cuando dQ/dt = 0 → Q* = 250), pero no describe cómo ni en cuánto tiempo llega el sistema ahí.',
    rkAdvantage:
      'RK4 reconstruye toda la curva transitoria Q(t) desde t₀ hasta t_f con error global O(h⁴) y sin derivadas analíticas.',
    synergyWithRK:
      'Las raíces identifican el estado estacionario; RK4 muestra el camino temporal hacia ese equilibrio.',
  },
  {
    number: '05',
    dateEx: '24/11',
    dateEv: '26/11',
    name: 'Métodos de 2 Puntos (Bisección / Regla Falsa)',
    shortName: '05 Métodos 2 Puntos',
    shortContrast: 'Solo busca ceros en [a, b] 1D; RK4 acopla x e y para simular trayectorias.',
    scores: { overall: 35, precision: 45, dynamic: 15, autonomy: 55 },
    solvesWhat: 'Aísla una raíz de g(x) = 0 dentro de un intervalo cerrado [a, b] con cambio de signo.',
    requiresWhat: 'Una función continua 1D y dos extremos con signos opuestos.',
    limitationForDynamicSystems:
      'Solo encuentra ceros puntuales en 1D; no integra ecuaciones diferenciales ni sigue trayectorias dependientes del estado y.',
    rkAdvantage:
      'RK4 avanza sobre intervalos sucesivos acoplando el estado actual yₙ con múltiples pendientes internas (k₁, k₂, k₃, k₄).',
    synergyWithRK:
      'Puede usarse sobre una simulación RK4 para hallar el instante exacto en que un servidor supera cierto umbral crítico.',
  },
  {
    number: '06',
    dateEx: '01/12',
    dateEv: '03/12',
    name: 'Diferenciación Numérica',
    shortName: '06 Diferenciación',
    shortContrast: 'Estima pendientes desde datos y amplifica ruido; RK4 integra pendientes de forma estable.',
    scores: { overall: 44, precision: 50, dynamic: 35, autonomy: 45 },
    solvesWhat: 'Aproxima la derivada f\'(x) a partir de valores discretos cercanos (diferencias finitas).',
    requiresWhat: 'Conocer previamente la función o tabla y(x) para estimar su pendiente.',
    limitationForDynamicSystems:
      'Opera en sentido inverso: estima pendientes a partir de datos, y además amplifica el ruido numérico si h es muy pequeño.',
    rkAdvantage:
      'RK4 resuelve el problema directo de la ingeniería: dada la tasa de cambio conocida f(x, y), reconstruye la función desconocida y(x) de forma estable.',
    synergyWithRK:
      'La diferenciación mide tasas instantáneas; RK4 las integra para predecir el comportamiento completo.',
  },
  {
    number: '07',
    dateEx: '10/12',
    dateEv: '10/12',
    name: 'Integración Numérica (Trapecio / Simpson)',
    shortName: '07 Integración Num.',
    shortContrast: 'Solo integra y\'=g(x) sin y; RK4 generaliza Simpson 1/3 a dy/dx=f(x,y).',
    scores: { overall: 68, precision: 90, dynamic: 55, autonomy: 65 },
    solvesWhat: 'Calcula el área bajo una curva ∫ g(x) dx cuando el integrando depende solo de la variable independiente x.',
    requiresWhat: 'Que la derivada y\' = g(x) NO dependa de la variable dependiente y.',
    limitationForDynamicSystems:
      'No puede aplicarse directamente a ecuaciones como dQ/dt = 100 - 0.4Q, porque para evaluar el integrando hace falta conocer Q(t) previamente.',
    rkAdvantage:
      'RK4 generaliza la regla de Simpson 1/3 al caso acoplado dy/dx = f(x, y). Cuando f no depende de y, RK4 coincide exactamente con Simpson 1/3.',
    synergyWithRK:
      'Es el antecedente directo más cercano: RK4 conserva los pesos (1, 4, 1)/6 de Simpson pero evaluando k₂ y k₃ sobre estimaciones de y.',
  },
  {
    number: '08',
    dateEx: '15/12',
    dateEv: '17/12',
    name: 'Método de Runge-Kutta (Tema Actual)',
    shortName: '08 Runge-Kutta (RK4)',
    shortContrast: 'Máximo rendimiento en EDO dinámicas O(h⁴) con 4 evaluaciones y sin derivadas simbólicas.',
    scores: { overall: 96, precision: 96, dynamic: 100, autonomy: 95 },
    solvesWhat: 'Resuelve Problemas de Valor Inicial dy/dx = f(x, y), y(x₀) = y₀ para sistemas dinámicos reales.',
    requiresWhat: 'Solo la función f(x, y), la condición inicial (x₀, y₀) y el tamaño de paso h.',
    limitationForDynamicSystems:
      'Requiere 4 evaluaciones por paso en RK4 y elegir un paso h adecuado para mantener estabilidad numérica.',
    rkAdvantage:
      'Alcanza orden global O(h⁴) sin calcular derivadas parciales ni derivadas de orden superior, combinando cuatro pendientes ponderadas.',
    synergyWithRK:
      'Culmina el curso integrando la idea de pasos discretos, interpolación de pendientes y cuadratura ponderada en un solo algoritmo general.',
  },
];

export interface ScientificArticle {
  id: string;
  tag: string;
  title: string;
  authorsYear: string;
  venue: string;
  problem: string;
  methodUsed: string;
  keyResult: string;
  equation: string;
  pdfUrl: string;
}

export const SCIENTIFIC_ARTICLES: ScientificArticle[] = [
  {
    id: 'liu-2003-ip',
    tag: 'ARTÍCULO 1 // REDES IP (DIAPOSITIVA 17)',
    title: 'Fluid Models and Solutions for Large-Scale IP Networks',
    authorsYear: 'Liu, Lo Presti, Misra, Towsley y Gu (2003)',
    venue: "ACM SIGMETRICS '03",
    problem:
      'Simular redes con cientos de routers y flujos TCP para conocer la longitud de colas, pérdida de paquetes y latencia sin la lentitud de simular paquete por paquete.',
    methodUsed:
      'Ecuaciones diferenciales de flujo fluido resueltas con Runge-Kutta de cuarto orden (RK4) de paso fijo en lenguaje C con h = 1 ms.',
    keyResult:
      'Simularon una red de más de 1,000 nodos y 176,000 flujos TCP mucho más rápido que un simulador discreto (ns) manteniendo alta precisión.',
    equation: 'dQ/dt = λ(t) − μ(t)·Q  (misma estructura que nuestro ejercicio dQ/dt = 100 − 0.4Q)',
    pdfUrl: 'https://eeweb.engineering.nyu.edu/faculty/yongliu/docs/sig03.pdf',
  },
  {
    id: 'florentino-2019-sir',
    tag: 'ARTÍCULO 2 // EPIDEMIAS SIR (DIAPOSITIVA 18)',
    title: 'Simulación de dos enfermedades epidemiológicas de República Dominicana a través del modelo SIR',
    authorsYear: 'Florentino Lorenzo y Ramírez Contrera (2019)',
    venue: 'ROCA, 15(4)',
    problem:
      'Simular la evolución de casos sospechosos de Zika y Chikungunya de 2016 en una población de 10,135,105 habitantes durante 37 semanas epidemiológicas.',
    methodUsed:
      'Sistema acoplado de 3 EDO (Susceptibles, Infectados, Recuperados) resuelto numéricamente con RK4 usando γ = 0.003861 y distintos valores de β.',
    keyResult:
      'Las trayectorias numéricas reprodujeron el comportamiento observado con exactitud aceptable y sin inestabilidades numéricas falsas.',
    equation: 'dS/dt = −β·S·I,   dI/dt = β·S·I − γ·I,   dR/dt = γ·I',
    pdfUrl: 'https://dialnet.unirioja.es/descarga/articulo/7121976.pdf',
  },
];
