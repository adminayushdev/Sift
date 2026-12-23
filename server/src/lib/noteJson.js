export function noteIdOf(note) {
  return String(note.id ?? note._id);
}

export function toNoteJson(note) {
  const json = typeof note.toJSON === 'function' ? note.toJSON() : note;
  return {
    id: noteIdOf(note),
    videoId: String(json.videoId),
    time: json.time ?? 0,
    text: json.text,
  };
}
