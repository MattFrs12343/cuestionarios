// Shared presentation primitives for questionnaire result sections.
// Mirrors the "Histórico Médico" card, grid, typography and badge language
// already used on the questionnaire Show pages.
//
// The same primitives are reused for the JPG export. In print mode they avoid
// `dark:` classes (the export container lives outside the page theme) and use a
// table-based two-column layout because html2canvas does not support CSS Grid.

import { Children, createContext, useContext } from 'react';
import { hasManeuverAnswer, hasManeuverGroupAnswers } from '@/Pages/Questionnaires/MotorManeuvers/definitions';

const ResultsPrintContext = createContext(false);

export function ResultsPrintProvider({ children }) {
    return <ResultsPrintContext.Provider value={true}>{children}</ResultsPrintContext.Provider>;
}

const usePrint = () => useContext(ResultsPrintContext);

export const resultCardClass =
    'rounded-xl border border-gray-200 bg-gray-50 p-6 dark:border-zinc-500 dark:bg-zinc-600';

export const resultGridClass = 'grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2';

export function ResultCard({ title, subtitle, accent = 'bg-blue-600', className = '', children }) {
    const print = usePrint();

    return (
        <section className={`${print ? 'rounded-lg border border-gray-300 bg-gray-50 p-4' : resultCardClass} ${className}`}>
            <div className={print ? 'mb-3 flex items-center' : 'mb-4 flex items-center'}>
                <div
                    className={`${print ? 'bg-blue-700' : accent} ${print ? 'mr-2 h-6 w-1' : 'mr-3 h-8 w-1'} shrink-0 rounded-full`}
                    aria-hidden="true"
                />
                <div className="min-w-0">
                    <h3 className={print ? 'break-words text-lg font-bold text-gray-900' : 'break-words text-xl font-semibold text-gray-800 dark:text-zinc-200'}>
                        {title}
                    </h3>
                    {subtitle && (
                        <p className={print ? 'mt-0.5 text-xs text-gray-600' : 'mt-1 text-sm text-gray-500 dark:text-zinc-400'}>
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {children}
        </section>
    );
}

export function ResultGrid({ className = '', children }) {
    const print = usePrint();

    if (!print) {
        return <dl className={`${resultGridClass} ${className}`}>{children}</dl>;
    }

    // html2canvas does not lay out CSS Grid correctly, so the export uses a
    // two-column table. Each pair of fields keeps the same reading order as the
    // on-screen grid: left-to-right, top-to-bottom.
    const items = Children.toArray(children);
    const rows = [];
    for (let index = 0; index < items.length; index += 2) {
        rows.push(items.slice(index, index + 2));
    }

    return (
        <table className={`w-full ${className}`} style={{ tableLayout: 'fixed', borderCollapse: 'collapse' }}>
            <tbody>
                {rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                        {[0, 1].map(column => (
                            <td
                                key={column}
                                style={{
                                    width: '50%',
                                    boxSizing: 'border-box',
                                    verticalAlign: 'top',
                                    paddingBottom: '12px',
                                    paddingRight: column === 0 ? '16px' : 0,
                                }}
                            >
                                {row[column] || null}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export function ResultItem({ label, className = '', children }) {
    const print = usePrint();
    const Label = print ? 'div' : 'dt';
    const Value = print ? 'div' : 'dd';

    return (
        <div className={`min-w-0 break-inside-avoid ${className}`}>
            <Label className={print ? 'break-words text-[11px] font-semibold text-gray-700' : 'break-words text-sm font-medium text-gray-500 dark:text-zinc-400'}>
                {label}
            </Label>
            <Value className={print ? 'mt-1 break-words text-xs text-gray-900' : 'mt-1.5 break-words text-sm text-gray-900 dark:text-zinc-100'}>
                {children}
            </Value>
        </div>
    );
}

export function ResultChildren({ children }) {
    const print = usePrint();

    return (
        <div className={print ? 'mt-2 border-l-2 border-gray-300 pl-3' : 'mt-3 border-l-2 border-gray-200 pl-4 dark:border-zinc-500'}>
            {print ? <div className="space-y-2">{children}</div> : <dl className="space-y-3">{children}</dl>}
        </div>
    );
}

const badgeBase = 'inline-flex max-w-full items-center';
const badgeScreen = `${badgeBase} rounded-full px-2.5 py-0.5 text-xs font-medium`;
const badgePrint = `${badgeBase} rounded px-1.5 py-0.5 text-[10px] font-bold`;

export function NeutralBadge({ children }) {
    const print = usePrint();

    return (
        <span className={`${print ? badgePrint : badgeScreen} ${print ? 'bg-gray-200 text-gray-700' : 'bg-gray-100 text-gray-700 dark:bg-zinc-500/60 dark:text-zinc-200'}`}>
            {children}
        </span>
    );
}

export function BooleanBadge({ value }) {
    const print = usePrint();
    const badgeClass = print ? badgePrint : badgeScreen;

    if (value === true || value === 1) {
        return <span className={`${badgeClass} ${print ? 'bg-red-100 text-red-800' : 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300'}`}>SIM</span>;
    }

    if (value === false || value === 0) {
        return <span className={`${badgeClass} ${print ? 'bg-green-100 text-green-800' : 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300'}`}>NÃO</span>;
    }

    return <NeutralBadge>Não informado</NeutralBadge>;
}

export function ResultText({ value }) {
    if (value === null || value === undefined || value === '') {
        return <NeutralBadge>Não informado</NeutralBadge>;
    }

    return <span className="whitespace-pre-wrap break-words">{value}</span>;
}

export function DependentValue({ applies, value, children }) {
    if ((applies === false || applies === 0) && !hasManeuverAnswer(value)) {
        return <NeutralBadge>Não se aplica</NeutralBadge>;
    }

    return children;
}

export function fieldDisplay(field, value) {
    switch (field.type) {
        case 'boolean':
            return <BooleanBadge value={value} />;
        case 'number':
            return value === null || value === undefined || value === ''
                ? <NeutralBadge>Não informado</NeutralBadge>
                : <span>{value} segundos</span>;
        case 'text':
            return <ResultText value={value} />;
        case 'select':
        case 'side-radio': {
            const option = field.options?.find(([key]) => key === value);
            return <ResultText value={option?.[1]} />;
        }
        case 'hand-side': {
            if (!Array.isArray(value) || value.length === 0) {
                return <NeutralBadge>Não informado</NeutralBadge>;
            }

            if (value.length === 2) {
                return <span>Bilateral</span>;
            }

            const labels = field.sideLabels || ['Mão direita', 'Mão esquerda'];
            return <span>{value[0] === 'Direita' ? labels[0] : labels[1]}</span>;
        }
        case 'checks': {
            if (!Array.isArray(value) || value.length === 0) {
                return <NeutralBadge>Não informado</NeutralBadge>;
            }

            const labels = field.options
                ?.filter(([key]) => value.includes(key))
                .map(([, label]) => label) || [];

            return labels.length
                ? <span>{labels.join('; ')}</span>
                : <NeutralBadge>Não informado</NeutralBadge>;
        }
        default:
            return <ResultText value={value} />;
    }
}

// Renders a definition field and every complementary child field. Children stay
// visible even when the parent answer is negative or missing; their state is
// communicated through the same neutral badges used by "Histórico Médico".
export function ManeuverResultField({ field, questionnaire, parentValue }) {
    if (field.type === 'interruption-times') {
        return null;
    }

    const value = questionnaire[field.key];
    const children = (field.children || []).filter(child => child.type !== 'interruption-times');
    const isDependent = parentValue !== undefined;
    const displayedValue = isDependent
        ? <DependentValue applies={parentValue} value={value}>{fieldDisplay(field, value)}</DependentValue>
        : fieldDisplay(field, value);

    return (
        <ResultItem label={field.label}>
            {displayedValue}
            {children.length > 0 && (
                <ResultChildren>
                    {children.map(child => (
                        <ManeuverResultField
                            key={child.key}
                            field={child}
                            questionnaire={questionnaire}
                            parentValue={value}
                        />
                    ))}
                </ResultChildren>
            )}
        </ResultItem>
    );
}

export function ManeuverResultsDisplay({ definition, questionnaire, print = false, accent }) {
    return (
        <ResultsPrintContext.Provider value={print}>
            <ResultCard title={definition.assessment} accent={accent}>
                <div className={print ? 'space-y-5' : 'space-y-8'}>
                    {definition.groups.map(group => {
                        const evaluated = !group.optional || hasManeuverGroupAnswers(group, questionnaire);

                        return (
                            <section key={group.title} className={definition.groups.length > 1 && !print ? 'rounded-lg border border-gray-200 bg-white p-4 dark:border-zinc-500 dark:bg-zinc-700' : undefined}>
                                {definition.groups.length > 1 ? (
                                    <div className={print ? 'mb-2' : 'mb-4'}>
                                        <h4 className={print ? 'text-sm font-bold text-gray-900' : 'text-base font-semibold text-gray-900 dark:text-zinc-100'}>
                                            {group.title}
                                        </h4>
                                        {!evaluated && (
                                            <p className={print ? 'mt-0.5 text-[11px] text-gray-600' : 'mt-1 text-sm text-gray-500 dark:text-zinc-400'}>
                                                Bloco não avaliado nesta aplicação.
                                            </p>
                                        )}
                                    </div>
                                ) : group.title !== definition.assessment ? (
                                    <h4 className={print ? 'mb-2 text-sm font-bold text-gray-900' : 'mb-4 text-base font-semibold text-gray-900 dark:text-zinc-100'}>
                                        {group.title}
                                    </h4>
                                ) : null}

                                <ResultGrid>
                                    {group.fields.map(field => (
                                        <ManeuverResultField
                                            key={field.key}
                                            field={field}
                                            questionnaire={questionnaire}
                                        />
                                    ))}
                                </ResultGrid>
                            </section>
                        );
                    })}
                </div>
            </ResultCard>
        </ResultsPrintContext.Provider>
    );
}
