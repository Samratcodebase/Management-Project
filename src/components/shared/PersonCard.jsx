export function PersonCard({ person, onRemove, onPointerStart }) {
  return (
    <div
      className="person-card"
      draggable
      data-person={person.id}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', person.id)
        event.dataTransfer.effectAllowed = 'move'
        event.currentTarget.classList.add('dragging')
      }}
      onDragEnd={(event) => {
        event.currentTarget.classList.remove('dragging')
        document.querySelectorAll('.over').forEach((element) => element.classList.remove('over'))
      }}
      onPointerDown={(event) => onPointerStart(event, person.id)}
      title="Drag to move"
    >
      <button className="remove-person" type="button" aria-label={`Remove ${person.name}`} onClick={() => onRemove(person.id)}>×</button>
      <div className="avatar">
        {person.image ? <img src={person.image} alt="" /> : person.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()}
      </div>
      <div className="person-name">{person.name}</div>
    </div>
  )
}

