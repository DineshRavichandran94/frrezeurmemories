import { Fragment } from 'react';

function emphasize(text, phrase) {
  if (!phrase) return text;
  const index = text.indexOf(phrase);
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <em>{phrase}</em>
      {text.slice(index + phrase.length)}
    </>
  );
}

export default function EditableHeading({ text = '', emphasis = '' }) {
  const lines = String(text).split('\n');
  return lines.map((line, index) => (
    <Fragment key={`${index}-${line}`}>
      {emphasize(line, emphasis)}
      {index < lines.length - 1 && <br />}
    </Fragment>
  ));
}
