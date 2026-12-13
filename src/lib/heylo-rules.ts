export const tags = ['Todos', 'Charla', 'Vivencias', 'Palabras de aliento', 'Frase Célebre / Positiva', 'Frases Célebres', 'Salidas y Grupos'];
export const intentions = ['Solo charlar', 'Amistad', 'Grupos y Salidas', 'Citas'];
export const guidelines = ['Respeto mutuo y cero discriminación.', 'No compartir imágenes íntimas o sexuales ni datos de terceros sin consentimiento.', 'Uso legal de la comunidad, sin spam.'];
export const reportReasons = ['Falta de respeto / Discriminación', 'Posible menor de edad', 'Contenido sexual / íntimo', 'Spam'];
export function ageFromBirth(birth: string, today = new Date()) {
 const date = new Date(birth + 'T12:00:00');
 if (!birth || Number.isNaN(date.getTime()) || date > today) return -1;
 let age = today.getFullYear() - date.getFullYear();
 if (today.getMonth() < date.getMonth() || (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())) age--;
 return age;
}
export function ageRoom(age: number) { return age < 18 ? null : age <= 35 ? 'young' : age <= 50 ? 'middle' : 'senior'; }
export function photosUnlocked(mine: number, theirs: number) { return mine >= 5 && theirs >= 5; }
export function shouldSuspend(reporters: string[]) { return new Set(reporters).size >= 3; }
export function sponsoredAfter(index: number) { return (index + 1) % 5 === 0; }
