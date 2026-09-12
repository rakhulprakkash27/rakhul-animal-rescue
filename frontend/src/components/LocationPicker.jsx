export default function LocationPicker({ required = false }) {
  return <input required={required} type="text" name="location" placeholder="Street, area or landmark" />
}