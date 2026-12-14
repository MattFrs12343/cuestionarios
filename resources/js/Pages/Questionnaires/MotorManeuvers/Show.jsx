import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { EyeIcon, UserIcon } from '@heroicons/react/24/outline';
import AnexosUploader from '@/Components/AnexosUploader';
import ImageZoomModal from '@/Components/ImageZoomModal';
import { QuestionnairePriorityIndicator } from '@/Components/Questionnaires/Priority';
import { ResultCard, ResultGrid, ResultItem, ResultText } from '@/Components/Questionnaires/ResultsDisplay';
import { QUESTIONNAIRE_ACTIONS as QA, QUESTIONNAIRE_THEMES as QT } from '@/Components/Questionnaires/presentation';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { formatDateShort } from '@/Utils/dateFormatter';

function Details({ fields }) {
    return (
        <ResultGrid>
            {fields.map(([label, value]) => (
                <ResultItem key={label} label={label}><ResultText value={value} /></ResultItem>
            ))}
        </ResultGrid>
    );
}

function ExamImage({ label, src, empty, onOpen }) {
    return (
        <div>
            <h4 className="mb-2 text-sm font-medium text-gray-500 dark:text-zinc-400">{label}</h4>
            {src ? (
                <button type="button" aria-label={`Ampliar ${label.toLowerCase()}`} onClick={() => onOpen({ src, label })}
                    className="w-full rounded-lg border border-gray-300 bg-white p-2 dark:border-zinc-500">
                    <img src={src} alt={label} className="max-h-72 w-full object-contain" />
                </button>
            ) : <p className="text-sm">{empty}</p>}
        </div>
    );
}

export default function ManeuverShow({
    auth, questionnaire: q, pedidoMedicoUrl, assinaturaPacienteUrl, can = {},
    title, slug, themeKey, Instructions, Results, exportImage,
}) {
    const theme = QT[themeKey];
    const [image, setImage] = useState(null);
    const [exporting, setExporting] = useState(false);
    const [exportError, setExportError] = useState('');

    async function download() {
        setExporting(true);
        setExportError('');
        try {
            await exportImage(q, assinaturaPacienteUrl);
        } catch {
            setExportError('Não foi possível exportar. Tente novamente.');
        } finally {
            setExporting(false);
        }
    }

    return (
        <AuthenticatedLayout user={auth.user} header={
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
                <div className={`${theme.accent} rounded-lg p-2 text-white`}><EyeIcon className="h-6 w-6" aria-hidden="true" /></div>
                <div>
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-zinc-200 sm:text-xl">Visualizar Questionário</h2>
                    <p className="text-xs text-gray-600 dark:text-zinc-400">{title}</p>
                </div>
            </div>
        }>
            <Head title={`${title} — ${q.nome_completo}`} />
            <QuestionnairePriorityIndicator />
            <div className="mx-auto max-w-4xl py-4 sm:px-6 sm:py-8 lg:px-8">
                <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-zinc-600 dark:bg-zinc-700">
                    <div className={`${theme.header} flex flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:justify-between`}>
                        <div className="flex min-w-0 items-center gap-4">
                            <div className="shrink-0 rounded-full bg-white/20 p-4"><UserIcon className="h-8 w-8 text-white" aria-hidden="true" /></div>
                            <div className="min-w-0">
                                <h1 className="break-words text-2xl font-bold text-white">{q.nome_completo}</h1>
                                <p className={`${theme.caption} mt-1 break-words text-sm`}>RG/CPF: {q.rg_ou_cpf || 'Não informado'}</p>
                            </div>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                            <Link href={route(`questionnaires.${slug}.index`)} className={QA.neutral}>Voltar</Link>
                            {can.edit && <Link href={route(`questionnaires.${slug}.edit`, q.id)} className={QA.primary}>Editar</Link>}
                            <button type="button" onClick={download} disabled={exporting} className={QA.export}>
                                {exporting ? 'Exportando...' : 'Exportar JPG'}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-6 p-4 text-gray-900 dark:text-zinc-100 sm:p-6">
                        {exportError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{exportError}</p>}
                        <ResultCard title="Dados Básicos" accent={theme.accent}>
                            <Details fields={[
                                ['Nome', q.nome_completo], ['RG ou CPF', q.rg_ou_cpf],
                                ['Nascimento', formatDateShort(q.data_nascimento)], ['Idade', q.idade],
                                ['Sexo', q.sexo], ['Data do exame', formatDateShort(q.data_exame)],
                                ['Clínica', q.clinica], ['Equipe', q.team?.name],
                            ]} />
                        </ResultCard>
                        <ResultCard title="Dados da Avaliação" accent={theme.accent}>
                            <Details fields={ [['Avaliador', q.nome_avaliador], ['CID', q.cid]] } />
                        </ResultCard>
                        <Results questionnaire={q} accent={theme.accent} />
                        {q.comentario && (
                            <ResultCard title="Comentários e Observações" accent={theme.accent}>
                                <ResultText value={q.comentario} />
                            </ResultCard>
                        )}
                        <ResultCard title="Arquivos e Assinatura" accent={theme.accent}>
                            <div className="grid gap-4 md:grid-cols-2">
                                <ExamImage label="Pedido médico" src={pedidoMedicoUrl} empty="Nenhum pedido médico anexado." onOpen={setImage} />
                                <ExamImage label="Assinatura do avaliador" src={assinaturaPacienteUrl} empty="Nenhuma assinatura registrada." onOpen={setImage} />
                            </div>
                            <div className="mt-6"><AnexosUploader type={slug} id={q.id} existing={q.attachments || []} readOnly /></div>
                        </ResultCard>
                        <details className="rounded-xl border border-gray-200 p-4 dark:border-zinc-500 sm:p-6">
                            <summary className="cursor-pointer font-semibold">Instruções e observações técnicas</summary>
                            <div className="mt-4"><Instructions /></div>
                        </details>
                        {q.last_modified_by && (
                            <p className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm dark:border-blue-800 dark:bg-blue-900/20">
                                Última modificação: {q.last_modified_by}
                            </p>
                        )}
                    </div>
                </article>
            </div>
            <ImageZoomModal isOpen={!!image} onClose={() => setImage(null)} imageSrc={image?.src} imageAlt={image?.label} />
        </AuthenticatedLayout>
    );
}
