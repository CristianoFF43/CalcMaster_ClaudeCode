// ============================================================
// CalcMaster — Termos de Uso
// Rota: /termos (pública)
// ============================================================

import { useEffect } from 'react'
import LegalLayout, { legalStyles as s } from './LegalLayout'

export default function TermsPage() {
  useEffect(() => {
    document.title = 'Termos de Uso · CalcMaster'
  }, [])

  return (
    <LegalLayout title="Termos de Uso" updatedAt="16 de maio de 2026">
      <p style={s.p}>
        Bem-vindo ao <strong style={s.strong}>CalcMaster</strong>. Estes Termos de Uso
        ("Termos") regulam o acesso e a utilização da plataforma CalcMaster ("Plataforma",
        "Serviço"), disponibilizada via web. Ao criar uma conta, acessar ou utilizar o
        Serviço, você ("Usuário") declara ter lido, compreendido e concordado integralmente
        com estes Termos. Caso não concorde, não utilize a Plataforma.
      </p>

      <h2 style={s.h2}>1. Sobre o Serviço</h2>
      <p style={s.p}>
        O CalcMaster é uma plataforma educacional de cálculo mental e técnicas de
        matemática rápida (incluindo o método Trachtenberg), oferecida em modelos gratuito
        e premium (assinatura). O conteúdo é fornecido com finalidade exclusivamente
        educacional e de treinamento de habilidades cognitivas.
      </p>

      <h2 style={s.h2}>2. Cadastro e Conta</h2>
      <ul style={s.ul}>
        <li style={s.li}>O cadastro é gratuito e exige um e-mail válido.</li>
        <li style={s.li}>
          O Usuário é responsável por manter a confidencialidade de suas credenciais e por
          todas as atividades realizadas em sua conta.
        </li>
        <li style={s.li}>
          É proibido criar contas com dados falsos, em nome de terceiros sem autorização ou
          de pessoas menores de 13 anos sem consentimento dos responsáveis legais.
        </li>
        <li style={s.li}>
          Reservamo-nos o direito de suspender ou excluir contas que violem estes Termos.
        </li>
      </ul>

      <h2 style={s.h2}>3. Planos, Pagamentos e Renovação</h2>
      <p style={s.p}>
        A Plataforma oferece um plano gratuito com funcionalidades limitadas e planos pagos
        (mensal e anual) com acesso ampliado. Os pagamentos são processados por gateway
        terceiro (Cakto) e regidos pelos termos do respectivo provedor.
      </p>
      <ul style={s.ul}>
        <li style={s.li}>Assinaturas são renovadas automaticamente até cancelamento pelo Usuário.</li>
        <li style={s.li}>
          O cancelamento pode ser solicitado a qualquer momento e produz efeitos ao final do
          ciclo já pago.
        </li>
        <li style={s.li}>
          Reembolsos seguem o Código de Defesa do Consumidor (Lei 8.078/90): direito de
          arrependimento em 7 dias corridos a contar da contratação.
        </li>
      </ul>

      <h2 style={s.h2}>4. Uso Permitido</h2>
      <p style={s.p}>
        O Usuário compromete-se a utilizar a Plataforma de forma lícita, ética e em
        conformidade com a legislação brasileira. É expressamente vedado:
      </p>
      <ul style={s.ul}>
        <li style={s.li}>Copiar, reproduzir, redistribuir ou comercializar o conteúdo do CalcMaster sem autorização.</li>
        <li style={s.li}>Realizar engenharia reversa, descompilar ou tentar acessar o código-fonte.</li>
        <li style={s.li}>Utilizar bots, scrapers ou ferramentas automatizadas para acessar o Serviço.</li>
        <li style={s.li}>Compartilhar credenciais ou comercializar acesso a contas premium.</li>
        <li style={s.li}>Manipular pontuações, XP, conquistas ou o ranking de forma fraudulenta.</li>
      </ul>

      <h2 style={s.h2}>5. Propriedade Intelectual</h2>
      <p style={s.p}>
        Todo o conteúdo da Plataforma — incluindo lições, exercícios, design, marca,
        algoritmos pedagógicos, logotipo e código-fonte — é de titularidade exclusiva do
        CalcMaster ou de seus licenciadores, protegido pelas Leis 9.279/96 (Propriedade
        Industrial) e 9.610/98 (Direitos Autorais). A licença concedida ao Usuário é
        limitada, pessoal, intransferível e revogável, restrita ao uso da Plataforma para
        os fins previstos.
      </p>

      <h2 style={s.h2}>6. Conteúdo Gerado pelo Usuário</h2>
      <p style={s.p}>
        Eventuais interações, comentários ou dados de progresso enviados pelo Usuário podem
        ser utilizados de forma anonimizada e agregada para fins de melhoria do Serviço,
        estatísticas e ranking.
      </p>

      <h2 style={s.h2}>7. Limitação de Responsabilidade</h2>
      <p style={s.p}>
        O CalcMaster é fornecido "no estado em que se encontra". Embora envidemos os
        melhores esforços para manter o Serviço disponível, seguro e livre de erros, não
        garantimos disponibilidade ininterrupta. Não nos responsabilizamos por:
      </p>
      <ul style={s.ul}>
        <li style={s.li}>Indisponibilidades decorrentes de manutenção, falhas de internet ou caso fortuito/força maior.</li>
        <li style={s.li}>Resultados específicos de aprendizado, que dependem do empenho individual do Usuário.</li>
        <li style={s.li}>Conteúdos de terceiros eventualmente referenciados ou linkados.</li>
      </ul>

      <h2 style={s.h2}>8. Suspensão e Encerramento</h2>
      <p style={s.p}>
        Podemos suspender ou encerrar o acesso do Usuário, com ou sem aviso prévio, em caso
        de violação destes Termos, uso fraudulento ou ordem judicial. O Usuário pode
        encerrar sua conta a qualquer momento na seção de perfil.
      </p>

      <h2 style={s.h2}>9. Alterações dos Termos</h2>
      <p style={s.p}>
        Estes Termos podem ser atualizados periodicamente. Alterações materiais serão
        comunicadas por e-mail ou aviso na Plataforma com antecedência razoável. O uso
        continuado após a atualização representa concordância com a nova versão.
      </p>

      <h2 style={s.h2}>10. Lei Aplicável e Foro</h2>
      <p style={s.p}>
        Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito
        o foro da comarca do domicílio do Usuário consumidor para dirimir quaisquer
        controvérsias.
      </p>

      <h2 style={s.h2}>11. Contato</h2>
      <p style={s.p}>
        Para dúvidas, solicitações ou notificações relacionadas a estes Termos, entre em
        contato em <a href="mailto:mentematematicaa@gmail.com" style={{ color: '#A78BFA' }}>mentematematicaa@gmail.com</a>.
      </p>
    </LegalLayout>
  )
}
