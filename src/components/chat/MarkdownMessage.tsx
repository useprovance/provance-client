import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MarkdownMessage({ content, streaming = false }: { content: string; streaming?: boolean }) {
	if (streaming) {
		return (
			<div className="py-0.5">
				<p className="text-[16px] leading-relaxed text-white whitespace-pre-wrap">{content}</p>
			</div>
		);
	}
	return (
		<div className="py-0.5">
			<ReactMarkdown
				remarkPlugins={[remarkGfm]}
				components={{
					p: ({ children }) => <p className="text-[16px] leading-relaxed text-white mb-4 last:mb-0">{children}</p>,
					strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
					em: ({ children }) => <em className="italic text-white/80">{children}</em>,
					ul: ({ children }) => <ul className="text-[16px] text-white mb-4 last:mb-0 pl-5 space-y-1.5 list-disc">{children}</ul>,
					ol: ({ children }) => <ol className="text-[16px] text-white mb-4 last:mb-0 pl-5 space-y-1.5 list-decimal">{children}</ol>,
					li: ({ children }) => <li className="text-[16px] text-white leading-relaxed">{children}</li>,
					a: ({ href, children }) => (
						<a
							href={href}
							target="_blank"
							rel="noopener noreferrer"
							className="text-sand underline underline-offset-2 hover:text-sand-light transition-colors break-all"
						>
							{children}
						</a>
					),
					h1: ({ children }) => <h1 className="text-[20px] font-semibold text-white mt-5 mb-2">{children}</h1>,
					h2: ({ children }) => <h2 className="text-[17px] font-semibold text-white mt-4 mb-2">{children}</h2>,
					h3: ({ children }) => <h3 className="text-[15px] font-semibold text-white mt-3 mb-1.5">{children}</h3>,
					blockquote: ({ children }) => (
						<blockquote className="border-l-2 border-sand/40 pl-4 my-3 text-white/60 italic">
							{children}
						</blockquote>
					),
					code: ({ children, className }) =>
						className?.includes('language-') ? (
							<code className="block text-[13px] font-mono text-white bg-white/6 border border-white/8 rounded-lg px-3 py-2.5 my-2 overflow-x-auto whitespace-pre">
								{children}
							</code>
						) : (
							<code className="text-[13px] font-mono text-white bg-white/8 px-1.5 py-0.5 rounded">{children}</code>
						),
					pre: ({ children }) => <div className="my-2 w-full overflow-hidden">{children}</div>,
					hr: () => <div className="border-t border-white/10 my-3" />,
					table: ({ children }) => (
						<div className="my-3 w-full overflow-x-auto">
							<table className="w-full text-[13px] border-collapse">{children}</table>
						</div>
					),
					thead: ({ children }) => <thead className="border-b border-white/15">{children}</thead>,
					tbody: ({ children }) => <tbody>{children}</tbody>,
					tr: ({ children }) => <tr className="border-b border-white/8 last:border-0">{children}</tr>,
					th: ({ children }) => (
						<th className="text-left px-3 py-2 font-semibold text-white/70 uppercase tracking-wider text-[11px]">
							{children}
						</th>
					),
					td: ({ children }) => (
						<td className="px-3 py-2 text-white/85 align-top">{children}</td>
					),
				}}
			>
				{content}
			</ReactMarkdown>
		</div>
	);
}

