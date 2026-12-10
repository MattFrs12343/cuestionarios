import IncompleteExport from '@/Components/Questionnaires/IncompleteExport';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import html2canvas from 'html2canvas';
import QuestionnaireExportView from '@/Components/QuestionnaireExportView';

export async function exportQuestionnaireToJPG(questionnaire, type, fileNamePrefix, patientName, hiddenFields = [], assinaturaPacienteUrl = null) {
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.left = '-9999px';
    tempContainer.style.top = '0';
    tempContainer.style.width = '210mm';
    document.body.appendChild(tempContainer);

    const root = createRoot(tempContainer);

    try {
        flushSync(() => root.render(
            questionnaire.incomplete ? <IncompleteExport questionnaire={questionnaire} /> : <QuestionnaireExportView questionnaire={questionnaire} type={type} hiddenFields={hiddenFields} assinaturaPacienteUrl={assinaturaPacienteUrl} />
        ));
        const page = tempContainer.firstElementChild;
        const ignoreElement = (element) =>
            element.tagName === 'IMG' &&
            (element.src.includes('/anexos/') || element.src.includes('/pedidos-medicos/'));

        await document.fonts.ready;
        await Promise.all(Array.from(page.querySelectorAll('img'))
            .filter(image => !ignoreElement(image))
            .map(image => image.decode()));

        const canvas = await html2canvas(page, {
            scale: 2,
            logging: false,
            backgroundColor: '#ffffff',
            windowWidth: 794,
            ignoreElements: ignoreElement,
        });

        const blob = await new Promise((resolve, reject) => {
            canvas.toBlob(value => {
                if (value) resolve(value);
                else reject(new Error('Não foi possível gerar a imagem.'));
            }, 'image/jpeg', 0.95);
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileNamePrefix}_${(patientName || 'questionario').replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.jpg`;
        document.body.appendChild(link);
        try {
            link.click();
        } finally {
            link.remove();
            URL.revokeObjectURL(url);
        }
    } finally {
        root.unmount();
        tempContainer.remove();
    }
}
