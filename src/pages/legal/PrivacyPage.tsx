// ============================================================
// CalcMaster — Política de Privacidade
// Rota: /privacidade (pública)
// ============================================================

import { useEffect } from 'react'
import LegalLayout, { legalStyles as s } from './LegalLayout'

export default function PrivacyPage() {
  useEffect(() => {
    document.title = 'Política de Privacidade · CalcMaster'
  }, [])

  return (
    <LegalLayout title="Política de Privacidade" updatedAt="16 de maio de 2026">
      <p style={s.p}>
        Esta Política de Privacidade descreve como o <strong style={s.strong}>CalcMaster</strong>{' '}
        coleta, utiliza, armazena e protege os dados pessoais dos seus usuários, em
        conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD) e
        com o Marco Civil da Internet (Lei nº 12.965/2014).
      </p>

      <h2 style={s.h2}>1. Controlador dos Dados</h2>
      <p style={s.p}>
        O CalcMaster atua como Controlador dos dados pessoais coletados na Plataforma.
        Contato do encarregado de dados (DPO):{' '}
        <a href="mailto:mentematematicaa@gmail.com" style={{ color: '#A78BFA' }}>
          mentematematicaa@gmail.com
        </a>.
      </p>

      <h2 style={s.h2}>2. Dados que Coletamos</h2>

      <h3 style={s.h3}>2.1. Dados fornecidos pelo Usuário</h3>
      <ul style={s.ul}>
        <li style={s.li}>E-mail e nome (no cadastro e gestão da conta).</li>
        <li style={s.li}>Dados de pagamento (processados diretamente pelo gateway Cakto — não armazenamos números de cartão).</li>
        <li style={s.li}>Eventuais informações enviadas em mensagens de suporte.</li>
      </ul>

      <h3 style={s.h3}>2.2. Dados coletados automaticamente</h3>
      <ul style={s.ul}>
        <li style={s.li}>Progresso de aprendizado (lições concluídas, XP, conquistas, ranking).</li>
        <li style={s.li}>Dados técnicos: endereço IP, tipo de navegador, sistema operacional, identificador de sessão.</li>
        <li style={s.li}>Métricas de uso anonimizadas via Vercel Analytics.</li>
      </ul>

      <h2 style={s.h2}>3. Finalidades do Tratamento</h2>
      <p style={s.p}>Tratamos seus dados pessoais para as seguintes finalidades:</p>
      <ul style={s.ul}>
        <li style={s.li}>Autenticar o acesso e prover funcionalidades da Plataforma.</li>
        <li style={s.li}>Registrar e exibir progresso, conquistas e ranking semanal.</li>
        <li style={s.li}>Processar pagamentos e gerenciar assinaturas.</li>
        <li style={s.li}>Comunicações operacionais (recuperação de senha, recibos, avisos de serviço).</li>
        <li style={s.li}>Melhoria contínua do Serviço e análises agregadas de uso.</li>
        <li style={s.li}>Prevenção a fraude, abuso e cumprimento de obrigações legais.</li>
      </ul>

      <h2 style={s.h2}>4. Bases Legais</h2>
      <p style={s.p}>
        O tratamento dos seus dados é fundamentado nas seguintes bases legais previstas no
        art. 7º da LGPD:
      </p>
      <ul style={s.ul}>
        <li style={s.li}><strong style={s.strong}>Execução de contrato</strong> — prestação do Serviço contratado.</li>
        <li style={s.li}><strong style={s.strong}>Consentimento</strong> — para comunicações de marketing opcionais.</li>
        <li style={s.li}><strong style={s.strong}>Legítimo interesse</strong> — segurança, prevenção a fraude e melhoria do Serviço.</li>
        <li style={s.li}><strong style={s.strong}>Cumprimento de obrigação legal</strong> — guarda de registros fiscais e de acesso.</li>
      </ul>

      <h2 style={s.h2}>5. Compartilhamento</h2>
      <p style={s.p}>
        O CalcMaster <strong style={s.strong}>não vende</strong> dados pessoais. Compartilhamos
        dados apenas com operadores estritamente necessários à operação:
      </p>
      <ul style={s.ul}>
        <li style={s.li}><strong style={s.strong}>Supabase</strong> — banco de dados e autenticação.</li>
        <li style={s.li}><strong style={s.strong}>Vercel</strong> — hospedagem e análise anonimizada de tráfego.</li>
        <li style={s.li}><strong style={s.strong}>Cakto</strong> — processamento de pagamentos.</li>
        <li style={s.li}>Autoridades públicas, quando exigido por lei ou ordem judicial.</li>
      </ul>

      <h2 style={s.h2}>6. Armazenamento e Segurança</h2>
      <p style={s.p}>
        Os dados são armazenados em servidores do Supabase, com criptografia em trânsito
        (TLS) e em repouso. Adotamos medidas técnicas e organizacionais, tais como:
      </p>
      <ul style={s.ul}>
        <li style={s.li}>Row Level Security (RLS) — isolamento de dados por usuário no banco.</li>
        <li style={s.li}>Headers de segurança (HSTS, CSP, X-Frame-Options).</li>
        <li style={s.li}>Controle de acesso administrativo restrito por papel.</li>
        <li style={s.li}>Monitoramento e auditoria de acessos.</li>
      </ul>

      <h2 style={s.h2}>7. Retenção</h2>
      <p style={s.p}>
        Mantemos seus dados pelo tempo necessário às finalidades descritas ou conforme
        exigido por lei. Logs de acesso são retidos por 6 meses (art. 15 do Marco Civil
        da Internet). Após a exclusão da conta, os dados são removidos em até 30 dias,
        ressalvadas obrigações legais de retenção.
      </p>

      <h2 style={s.h2}>8. Direitos do Titular</h2>
      <p style={s.p}>Nos termos do art. 18 da LGPD, você tem direito a:</p>
      <ul style={s.ul}>
        <li style={s.li}>Confirmar a existência de tratamento e acessar seus dados.</li>
        <li style={s.li}>Corrigir dados incompletos, inexatos ou desatualizados.</li>
        <li style={s.li}>Solicitar anonimização, bloqueio ou eliminação de dados.</li>
        <li style={s.li}>Solicitar portabilidade dos dados.</li>
        <li style={s.li}>Revogar o consentimento e opor-se ao tratamento.</li>
        <li style={s.li}>Apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</li>
      </ul>
      <p style={s.p}>
        Para exercer seus direitos, escreva para{' '}
        <a href="mailto:mentematematicaa@gmail.com" style={{ color: '#A78BFA' }}>
          mentematematicaa@gmail.com
        </a>.
      </p>

      <h2 style={s.h2}>9. Cookies</h2>
      <p style={s.p}>
        Utilizamos cookies estritamente necessários para autenticação e cookies analíticos
        anonimizados (Vercel Analytics). Não utilizamos cookies de publicidade
        comportamental. Você pode gerenciar cookies nas configurações do seu navegador.
      </p>

      <h2 style={s.h2}>10. Crianças e Adolescentes</h2>
      <p style={s.p}>
        O Serviço não é direcionado a menores de 13 anos. Caso identifiquemos cadastro
        nessa faixa etária sem consentimento dos responsáveis legais, a conta será
        encerrada e os dados, eliminados.
      </p>

      <h2 style={s.h2}>11. Transferência Internacional</h2>
      <p style={s.p}>
        Alguns dos nossos operadores (Supabase, Vercel) processam dados em infraestrutura
        localizada fora do Brasil. Garantimos que tais transferências obedecem aos
        requisitos do art. 33 da LGPD, com cláusulas contratuais e padrões adequados de
        proteção.
      </p>

      <h2 style={s.h2}>12. Alterações desta Política</h2>
      <p style={s.p}>
        Esta Política pode ser atualizada periodicamente. Mudanças relevantes serão
        comunicadas por e-mail ou aviso na Plataforma. A versão vigente estará sempre
        disponível nesta página.
      </p>

      <h2 style={s.h2}>13. Contato</h2>
      <p style={s.p}>
        Para qualquer questão relativa a privacidade e proteção de dados:{' '}
        <a href="mailto:mentematematicaa@gmail.com" style={{ color: '#A78BFA' }}>
          mentematematicaa@gmail.com
        </a>.
      </p>
    </LegalLayout>
  )
}
