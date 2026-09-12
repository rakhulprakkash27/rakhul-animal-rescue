export default function ImageUploader({ onChange }) {
  return <input className="file-input" type="file" accept="image/*" onChange={onChange} aria-label="Upload an animal photo" />
}