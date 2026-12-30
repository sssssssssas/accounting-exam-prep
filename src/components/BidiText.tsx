import { Fragment } from 'react';
import { tokenizeBidi } from '../utils/bidi';

interface BidiTextProps {
  text: string;
}

export function BidiText({ text }: BidiTextProps) {
  const tokens = tokenizeBidi(text);

  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'math') {
          return (
            <bdi key={idx} dir="ltr" className="bidi-math">
              {tok.value}
            </bdi>
          );
        }
        if (tok.type === 'ltr') {
          return (
            <bdi key={idx} dir="ltr" className="bidi-ltr">
              {tok.value}
            </bdi>
          );
        }
        return <Fragment key={idx}>{tok.value}</Fragment>;
      })}
    </>
  );
}
