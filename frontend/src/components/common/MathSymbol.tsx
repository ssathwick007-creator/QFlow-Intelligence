import React from 'react';

interface MathSymbolProps {
  symbol: string;
  className?: string;
}

/**
 * Renders common queueing theory symbols cleanly with proper HTML subscripts
 * and Unicode Greek glyphs instead of raw underscore/backslash LaTeX strings.
 */
export const MathSymbol: React.FC<MathSymbolProps> = ({ symbol, className = '' }) => {
  const renderFormatted = () => {
    switch (symbol) {
      case 'L_q':
        return (
          <>
            L<sub>q</sub>
          </>
        );
      case 'W_q':
        return (
          <>
            W<sub>q</sub>
          </>
        );
      case 'W_q = L_q / \\lambda':
        return (
          <>
            W<sub>q</sub> = L<sub>q</sub> / &lambda;
          </>
        );
      case 'W_q + (1 / \\mu)':
        return (
          <>
            W<sub>q</sub> + (1 / &mu;)
          </>
        );
      case 'P_0':
        return (
          <>
            P<sub>0</sub>
          </>
        );
      case 'P(W > 0) \\equiv C(c, a)':
      case 'P(W > 0)':
        return <>P(W &gt; 0)</>;
      case '\\lambda':
        return <>&lambda;</>;
      case '\\mu':
        return <>&mu;</>;
      case '1/\\mu':
        return <>1/&mu;</>;
      case '\\rho':
        return <>&rho;</>;
      case '\\gamma':
        return <>&gamma;</>;
      case 'c \\cdot \\mu':
        return <>c &middot; &mu;</>;
      case '\\lambda / (c\\mu)':
        return <>&lambda; / (c&mu;)</>;
      case 'W, L':
        return <>W, L</>;
      case '\\Delta_{capacity}':
        return (
          <>
            &Delta;<sub>cap</sub>
          </>
        );
      default:
        return (
          <>
            {symbol
              .replace(/\\lambda/g, 'λ')
              .replace(/\\mu/g, 'μ')
              .replace(/\\rho/g, 'ρ')
              .replace(/\\gamma/g, 'γ')
              .replace(/\\cdot/g, '·')}
          </>
        );
    }
  };

  return <span className={`font-mono ${className}`}>{renderFormatted()}</span>;
};
