import ManeuverShow from '../MotorManeuvers/Show';
import { Instructions, Results } from './Content';

export default function Show(props) {
    return (
        <ManeuverShow
            {...props}
            title="Manobra de Finger Tapping"
            slug="finger-tapping"
            themeKey="finger_tapping"
            Instructions={Instructions}
            Results={Results}
            exportImage={async (q, assinaturaPacienteUrl) => {
                const { exportQuestionnaireToJPG } = await import('@/Utils/exportMotorManeuver');
                await exportQuestionnaireToJPG(q, 'finger-tapping', 'questionario_finger-tapping', q.nome_completo, assinaturaPacienteUrl);
            }}
        />
    );
}
