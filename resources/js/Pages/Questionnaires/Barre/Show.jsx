import ManeuverShow from '../MotorManeuvers/Show';
import { Instructions, Results } from './Content';

export default function Show(props) {
    return (
        <ManeuverShow
            {...props}
            title="Teste de Barré"
            slug="barre"
            themeKey="barre"
            Instructions={Instructions}
            Results={Results}
            exportImage={async (q, assinaturaPacienteUrl) => {
                const { exportQuestionnaireToJPG } = await import('@/Utils/exportQuestionnaire');
                await exportQuestionnaireToJPG(q, 'barre', 'questionario_barre', q.nome_completo, [], assinaturaPacienteUrl);
            }}
        />
    );
}
