export default function ImageUploader({ onChange }) {
  return <input className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={onChange} aria-label="Upload an animal photo" />
}