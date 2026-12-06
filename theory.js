const lessons = [
  {title:'Fundamentos',html:`
    <p>Un resorte almacena energía cuando una carga deforma su material. Al retirar la carga, recupera su forma mientras el material permanezca en su régimen elástico. La pendiente de la curva carga–desplazamiento es la rigidez.</p>
    <div class="formula">F = k · δ &nbsp; · &nbsp; U = ½ k δ²</div>
    <p>En estas expresiones, F es la fuerza en newtons, δ el desplazamiento en milímetros y k la rigidez en N/mm. La energía U queda en N·mm. Divide entre 1 000 para expresarla en julios. La relación parte de un resorte lineal sin precarga.</p>
    <h3>Elegir el elemento</h3><ul><li><b>Compresión.</b> Dos asientos se acercan. El resorte empuja los apoyos y sus espiras se aproximan.</li><li><b>Extensión.</b> Los anclajes se separan. Los extremos transmiten una tracción y el resorte tira del mecanismo.</li><li><b>Torsión.</b> Dos brazos giran alrededor de un eje. El resorte opone un momento a ese giro.</li></ul>
    <p>La simulación aplica la carga gradualmente hasta su valor nominal. En cada instante resuelve el equilibrio estático. Una suspensión en marcha también intercambia energía con la masa y el amortiguador. El caso de la rueda representa el vehículo detenido.</p>`},
  {title:'Geometría y rigidez',html:`
    <p>El diámetro del alambre d determina su sección circular. El diámetro medio D se mide entre los centros del alambre en lados opuestos de una espira. Nₐ cuenta las vueltas que se deforman.</p>
    <div class="formula">D exterior = D + d &nbsp; · &nbsp; D interior = D − d<br>C = D / d</div>
    <p>El índice C mide la curvatura de la espira. Un índice pequeño incrementa la concentración de esfuerzos. Para comparar diseños fabricables, el laboratorio fija un intervalo de 4 a 12. El proveedor puede admitir otros valores.</p>
    <h3>Resortes axiales de espiras cerradas</h3><div class="formula">k = G d⁴ / (8 D³ Nₐ)</div>
    <p>Una fuerza axial produce un par en el alambre de cada vuelta. La torsión acumulada en todas las espiras produce el desplazamiento axial. G es el módulo de corte en MPa, equivalente a N/mm².</p>
    <p>Duplicar d multiplica la rigidez por 16 si se mantienen las otras variables. Duplicar D divide la rigidez por 8. Duplicar Nₐ reduce la rigidez a la mitad. Al cambiar una dimensión también cambian el índice y el esfuerzo.</p>
    <h3>Dimensionamiento inverso</h3><div class="formula">k objetivo = F / δ objetivo<br>d = ⁴√(8 k objetivo D³ Nₐ / G)</div>
    <p>Escoge una deflexión dentro del intervalo del caso, fija D y Nₐ y despeja d. Redondea al diámetro disponible y vuelve a comprobar el recorrido, la resistencia y la holgura.</p>`},
  {title:'Compresión',html:`
    <p>El resorte se instala sobre asientos paralelos con extremos cerrados y rectificados. El guiado ideal mantiene el eje alineado. La compresión acorta la longitud libre L₀ en δ.</p>
    <div class="formula">δ = F / k &nbsp; · &nbsp; L = L₀ − δ<br>N total = Nₐ + 2 &nbsp; · &nbsp; L sólida = (Nₐ + 2) d</div>
    <p>Al llegar a la altura sólida, las espiras entran en contacto. El modelo lineal deja de predecir la respuesta. El ensayo exige una carrera disponible L₀ − L sólida de al menos 1,15 δ. El 15 % es la reserva adoptada para el ejercicio.</p>
    <h3>Esfuerzo cortante</h3><div class="formula">Kᵥ = (4C − 1)/(4C − 4) + 0,615/C<br>τ máx. = Kᵥ · 8 F D / (π d³)</div>
    <p>El factor de Wahl Kᵥ corrige el efecto de curvatura y el corte directo. El esfuerzo máximo aparece en la cara interior de la espira. Para aproximar una hélice de paso pequeño se comprueba α ≈ arctan[(L₀ − 2d)/(π D Nₐ)] ≤ 12°.</p>
    <h3>Ejemplo del laboratorio</h3><p>Con d = 8 mm, D = 48 mm, Nₐ = 6 y G = 77 200 MPa, la rigidez es 59,57 N/mm. Una carga de 1 200 N acorta el resorte unos 20,15 mm. Si L₀ = 120 mm, quedan unos 35,85 mm antes del contacto entre todas las espiras.</p>`},
  {title:'Extensión',html:`
    <p>El cuerpo se enrolla con las espiras juntas. La tensión inicial Fᵢ es la carga que debe vencerse para separarlas. En el modelo de cuerpo ideal, los cierres y los ganchos son rígidos.</p>
    <div class="formula">δ = 0 para F ≤ Fᵢ<br>δ = (F − Fᵢ) / k para F &gt; Fᵢ</div>
    <p>Con las espiras abiertas, el esfuerzo del cuerpo depende de la fuerza total F, incluida la contribución de la tensión inicial. Se aplica el mismo factor de Wahl que en compresión. Antes de la apertura, el modelo conserva la tensión de formación aproximada a partir de Fᵢ.</p>
    <div class="formula">U incremental = Fᵢ δ + ½ k δ²</div>
    <p>Para el retorno del carro, parte del recorrido requerido y usa k objetivo = (F − Fᵢ)/δ. Una tensión inicial mayor reduce la elongación bajo la misma carga. Si Fᵢ alcanza la carga nominal, el carro pierde su recorrido de trabajo.</p>
    <h3>Extremos y anclajes</h3><p>Los ganchos reales se deforman y sus radios de curvatura concentran esfuerzos. El veredicto del carro cubre el cuerpo activo. La resistencia de ganchos, uniones y cable necesita su propia comprobación.</p>`},
  {title:'Torsión',html:`
    <p>El momento M aplicado a los brazos enrolla el cuerpo y reduce su diámetro. El alambre trabaja principalmente a flexión. Para el cuerpo de espiras juntas se emplea el módulo de Young E.</p>
    <div class="formula">M = F · brazo perpendicular<br>kθ = E d⁴ / (64 D Nₐ) &nbsp; · &nbsp; θ = M / kθ</div>
    <p>Usa M en N·mm. El giro θ resulta en radianes y kθ en N·mm/rad. Multiplica θ por 180/π para leer grados. La pantalla expresa la rigidez angular en N·m/rad.</p>
    <div class="formula">Kᵢ = (4C² − C − 1) / [4C(C − 1)]<br>σ máx. = Kᵢ · 32 M / (π d³)</div>
    <p>La fibra interior soporta el mayor esfuerzo. La rigidez angular considera brazos rígidos. Los brazos largos y flexibles aumentan el giro real.</p>
    <h3>Holgura del eje</h3><div class="formula">D cargado ≈ D Nₐ / [Nₐ + θ/(2π)]<br>Holgura diametral = D cargado − d − D eje</div>
    <p>Esta aproximación conserva la longitud del alambre al añadir vueltas. El caso de la bisagra exige 0,5 mm de holgura diametral al máximo giro. Si la espira toca el eje, la animación se detiene en el límite del modelo.</p>`},
  {title:'Materiales y seguridad',html:`
    <p>La rigidez depende de los módulos elásticos. La capacidad de resistir deformación permanente depende de la resistencia del alambre. Dos resortes con rigidez similar pueden tener márgenes de seguridad diferentes.</p>
    <table><thead><tr><th>Alambre</th><th>G (GPa)</th><th>E (GPa)</th><th>A</th><th>m</th></tr></thead><tbody><tr><td>Cromo-silicio</td><td>77,2</td><td>203,4</td><td>1974</td><td>0,108</td></tr><tr><td>Cuerda de piano</td><td>79,3</td><td>203,4</td><td>2211</td><td>0,145</td></tr><tr><td>Inoxidable 302</td><td>69,0</td><td>193,0</td><td>1867</td><td>0,146</td></tr></tbody></table>
    <div class="formula">Sᵤₜ estimada [MPa] = A / dᵐ &nbsp; (d en mm)<br>n axial = S corte / τ máx.<br>n angular = S flexión / σ máx.</div>
    <p>Para este ejercicio se estima el límite de corte como 0,50, 0,45 y 0,35 veces Sᵤₜ, respectivamente. Los coeficientes de flexión son 0,85, 0,78 y 0,61. Son estimaciones de predimensionamiento a temperatura ambiente. Se usa una sola aproximación por material en el intervalo de diámetros del laboratorio.</p>
    <p>Los tres mecanismos requieren n ≥ 1,5. Un valor entre 1 y 1,5 incumple el margen del ejercicio aunque el modelo siga siendo elástico. Cuando n &lt; 1 se alcanza el límite estimado antes de completar la carga. La deformación plástica posterior queda fuera del cálculo.</p>`},
  {title:'Alcance y referencias',html:`
    <p>El laboratorio resuelve resortes helicoidales cilíndricos de alambre redondo, carga centrada y respuesta elástica lineal. El éxito expresa que se cumplen los requisitos estáticos del caso. La animación representa una rampa de carga cuasiestática y muestra las dimensiones nominales del cuerpo.</p>
    <h3>Diseño para servicio</h3><ul><li><b>Fatiga.</b> Bajo carga repetida, separa el esfuerzo en componente media y alternante. Un análisis con datos de fatiga del alambre, acabado superficial y número de ciclos permite evaluar la vida.</li><li><b>Pandeo y vibración.</b> En un resorte largo sin guía, la carga crítica depende del apoyo y la esbeltez. En máquinas rápidas importa la relación entre la frecuencia de excitación y las frecuencias naturales.</li><li><b>Fabricación.</b> Contrasta las tolerancias de los diámetros, el paso, la altura sólida y la carga con mediciones. Temperatura, corrosión, relajación y tratamiento térmico modifican la respuesta.</li></ul>
    <h3>Bibliografía y datos</h3><ul><li>Jönköping University, <a href="https://mechanics.ju.se/MachineElements/springs.html" target="_blank" rel="noopener">Applied Mechanics · Springs</a>.</li><li>RoyMech, <a href="https://www.roymech.co.uk/Useful_Tables/Springs/Springs_helical.html" target="_blank" rel="noopener">resortes de compresión y extensión</a>.</li><li>RoyMech, <a href="https://www.roymech.co.uk/Useful_Tables/Springs/Springs_Torsion.html" target="_blank" rel="noopener">resortes de torsión</a>.</li><li>Budynas y Nisbett, <i>Shigley’s Mechanical Engineering Design</i>, cap. 10. <a href="https://www.gearulator.com/en/spring/" target="_blank" rel="noopener">Tabla de ajustes para alambres</a>.</li></ul>`}
];
