import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import IconButton from "../components/IconButton";
import GaleriaFotos from "../components/GaleriaFotos";
import FormularioEnviarFoto from "../components/FormularioEnviarFoto";
import FormularioPost from "../components/FormularioPost";
import PainelDireito from "../components/PainelDireito";
import PopupVinculoPessoa from "../components/PopupVinculoPessoa";
import DetalheVinculosUsuario from "../components/DetalheVinculosUsuario";
import GerarTokenResponsavel from "../components/GerarTokenResponsavel";
import ListaArvores from "../components/ListaArvores";
import { useFecharComEsc } from "../hooks/useFecharComEsc";
import CadastroArvore from "./CadastroArvore";

function IconePessoa() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.2-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.8-3.6-5-8-5Z" />
    </svg>
  );
}

function IconeUsuarios() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <circle cx="9" cy="7" r="3" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 20v-1c0-2.8 2.7-5 6-5s6 2.2 6 5v1" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 5.5a3 3 0 0 1 0 5.8M21 20v-1c0-2.3-1.8-4.2-4.3-4.8" />
    </svg>
  );
}

function IconeToken() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <circle cx="8" cy="12" r="5" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12.5 12h9M17 12v4M20 12v4" />
    </svg>
  );
}

function IconeImagem() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3 16 5-5 4 4 4-4 5 5" />
    </svg>
  );
}

function IconeGaleria() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function IconeMinhasFotos() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="7" y="7" width="14" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function IconeArvore() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M11,21v-4.3c-0.5,0.2-1,0.3-1.5,0.3C7,17,5,15,5,12.5c0-1.3,0.5-2.4,1.4-3.2C6.1,8.7,6,8.1,6,7.5C6,5,8,3,10.5,3 c1.6,0,2.9,0.8,3.8,2c0.1,0,0.2,0,0.2,0c3,0,5.5,2.5,5.5,5.5S17.5,16,14.5,16c-0.5,0-1-0.1-1.5-0.2V21H11z" />
    </svg>
  );
}

function IconeCasa() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 11.5 12 4l9 7.5" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"
      />
    </svg>
  );
}

function IconePost() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 5h16M4 12h16M4 19h10"
      />
    </svg>
  );
}

function IconeConsentimento() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m5 13 4 4L19 7" />
    </svg>
  );
}

function ListaConsentimentosPendentes({ arvores, confirmandoId, onConfirmar }) {
  if (arvores.length === 0) {
    return (
      <p className="text-forest-600">Nenhuma pendência de consentimento.</p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-forest-100 rounded-xl border border-forest-200 bg-white">
      {arvores.map((arvore) => (
        <li
          key={arvore.id}
          className="flex items-center justify-between gap-3 px-4 py-3"
        >
          <div>
            <p className="font-medium text-forest-900">
              {arvore.nome_crianca}
            </p>
            <p className="text-sm text-forest-600">
              {arvore.especie} · {arvore.escola}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onConfirmar(arvore.id)}
            disabled={confirmandoId === arvore.id}
            className="rounded-lg bg-forest-700 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
          >
            Confirmar
          </button>
        </li>
      ))}
    </ul>
  );
}

function ListaUsuarios({ usuarios, onSelecionar }) {
  if (usuarios.length === 0) {
    return <p className="text-forest-600">Nenhum usuário cadastrado.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-forest-100 rounded-xl border border-forest-200 bg-white">
      {usuarios.map((usuario) => (
        <li key={usuario.id}>
          <button
            type="button"
            onClick={() => onSelecionar(usuario)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-forest-50"
          >
            <div>
              <p className="font-medium text-forest-900">
                {usuario.user_metadata?.nome} {usuario.user_metadata?.sobrenome}
              </p>
              <p className="text-sm text-forest-600">{usuario.email}</p>
            </div>
            <span className="text-sm text-forest-500">Editar vínculos →</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function PainelAdmin() {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [fotos, setFotos] = useState([]);
  const [carregandoFotos, setCarregandoFotos] = useState(false);

  const [consentimentosPendentes, setConsentimentosPendentes] = useState([]);
  const [carregandoConsentimentos, setCarregandoConsentimentos] =
    useState(false);
  const [confirmandoId, setConfirmandoId] = useState(null);
  const [erroConsentimento, setErroConsentimento] = useState(null);

  const [visaoCentral, setVisaoCentral] = useState("inicio");
  const [painelAtivo, setPainelAtivo] = useState(null);

  const [nome, setNome] = useState("");
  const [sobrenome, setSobrenome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState("user");
  const [mensagem, setMensagem] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [avisos, setAvisos] = useState([]);

  const [vinculoMonitor, setVinculoMonitor] = useState(null);
  const [vinculoResponsavel, setVinculoResponsavel] = useState(null);
  const [popupVinculo, setPopupVinculo] = useState(null);

  const [usuarios, setUsuarios] = useState([]);
  const [carregandoUsuarios, setCarregandoUsuarios] = useState(false);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null);

  useFecharComEsc(
    painelAtivo !== null && popupVinculo === null,
    () => setPainelAtivo(null),
  );

  useEffect(() => {
    api
      .get("/api/arvores")
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, []);

  async function abrirTodasAsFotos() {
    setVisaoCentral("todas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/admin/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  async function abrirMinhasFotos() {
    setVisaoCentral("minhas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  async function abrirConsentimentosPendentes() {
    setVisaoCentral("consentimentos-pendentes");
    setErroConsentimento(null);
    setCarregandoConsentimentos(true);
    try {
      const res = await api.get("/api/admin/listar-consentimento", {
        params: { todos: false },
      });
      setConsentimentosPendentes(res.data.dados ?? []);
    } catch {
      setErroConsentimento("Não foi possível carregar as pendências.");
    } finally {
      setCarregandoConsentimentos(false);
    }
  }

  async function abrirUsuarios() {
    setVisaoCentral("usuarios");
    setCarregandoUsuarios(true);
    try {
      const res = await api.get("/api/admin/usuarios");
      setUsuarios(res.data.dados ?? []);
    } finally {
      setCarregandoUsuarios(false);
    }
  }

  function selecionarUsuario(usuario) {
    setUsuarioSelecionado(usuario);
    setPainelAtivo("detalhe-usuario");
  }

  async function confirmarConsentimento(arvoreId) {
    setErroConsentimento(null);
    setConfirmandoId(arvoreId);
    try {
      await api.post(`/api/admin/confirmar-consentimento/${arvoreId}`);
      setConsentimentosPendentes((atual) =>
        atual.filter((arvore) => arvore.id !== arvoreId),
      );
    } catch {
      setErroConsentimento("Não foi possível confirmar o consentimento.");
    } finally {
      setConfirmandoId(null);
    }
  }

  async function handleCriarUsuario(event) {
    event.preventDefault();
    setMensagem(null);
    setErro(null);
    setAvisos([]);
    setEnviando(true);

    try {
      const res = await api.post("/api/admin/usuarios", {
        email,
        password: senha,
        role,
        nome,
        sobrenome: sobrenome || null,
        monitor: vinculoMonitor,
        responsavel: vinculoResponsavel,
      });
      setMensagem(res.data.mensagem);
      setAvisos(res.data.avisos ?? []);
      setNome("");
      setSobrenome("");
      setEmail("");
      setSenha("");
      setRole("user");
      setVinculoMonitor(null);
      setVinculoResponsavel(null);
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível cadastrar o usuário.",
      );
    } finally {
      setEnviando(false);
    }
  }

  function resumoVinculo(vinculo) {
    if (!vinculo) return null;
    if (vinculo.associar_existente_id != null) {
      return "Será associado a um já cadastrado";
    }
    if (vinculo.arvore_ids && vinculo.arvore_ids.length > 0) {
      return `${vinculo.arvore_ids.length} árvore(s) vinculada(s) agora`;
    }
    return "Será associado mais tarde";
  }

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <nav className="grid grid-cols-2 gap-3 md:w-48">
        <IconButton
          icon={<IconePessoa />}
          label="Cadastrar usuário"
          onClick={() => setPainelAtivo("cadastrar-usuario")}
          active={painelAtivo === "cadastrar-usuario"}
        />
        <IconButton
          icon={<IconeImagem />}
          label="Enviar foto"
          onClick={() => setPainelAtivo("enviar-foto")}
          active={painelAtivo === "enviar-foto"}
        />
        <IconButton
          icon={<IconePost />}
          label="Novo post"
          onClick={() => setPainelAtivo("criar-post")}
          active={painelAtivo === "criar-post"}
        />
        <IconButton
          icon={<IconeGaleria />}
          label="Buscar todas as fotos"
          onClick={abrirTodasAsFotos}
          active={visaoCentral === "todas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeMinhasFotos />}
          label="Buscar suas fotos"
          onClick={abrirMinhasFotos}
          active={visaoCentral === "minhas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeConsentimento />}
          label="Consentimento pendente"
          onClick={abrirConsentimentosPendentes}
          active={visaoCentral === "consentimentos-pendentes"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeUsuarios />}
          label="Usuários"
          onClick={abrirUsuarios}
          active={visaoCentral === "usuarios"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeToken />}
          label="Gerar acesso temporário"
          onClick={() => setVisaoCentral("gerar-token")}
          active={visaoCentral === "gerar-token"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeArvore />}
          label="Cadastrar árvore"
          onClick={() => setVisaoCentral("cadastrar-arvore")}
          active={visaoCentral === "cadastrar-arvore"}
        />
        <IconButton
          icon={<IconeCasa />}
          label="Voltar à página inicial"
          onClick={() => setVisaoCentral("inicio")}
          active={visaoCentral === "inicio"}
          showPlus={false}
        />
      </nav>

      <div className="flex-1">
        {visaoCentral === "inicio" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Todas as árvores cadastradas
            </h2>
            {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
          </section>
        )}

        {visaoCentral === "cadastrar-arvore" && <CadastroArvore />}

        {visaoCentral === "todas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Todas as fotos da galeria
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}

        {visaoCentral === "minhas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Suas fotos
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}

        {visaoCentral === "consentimentos-pendentes" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Consentimentos pendentes
            </h2>
            {erroConsentimento && (
              <p className="mb-3 text-sm text-red-600">{erroConsentimento}</p>
            )}
            {carregandoConsentimentos ? (
              <Loading />
            ) : (
              <ListaConsentimentosPendentes
                arvores={consentimentosPendentes}
                confirmandoId={confirmandoId}
                onConfirmar={confirmarConsentimento}
              />
            )}
          </section>
        )}

        {visaoCentral === "usuarios" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Usuários cadastrados
            </h2>
            {carregandoUsuarios ? (
              <Loading />
            ) : (
              <ListaUsuarios usuarios={usuarios} onSelecionar={selecionarUsuario} />
            )}
          </section>
        )}

        {visaoCentral === "gerar-token" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Gerar acesso temporário
            </h2>
            <GerarTokenResponsavel />
          </section>
        )}
      </div>

      <PainelDireito
        aberto={painelAtivo !== null}
        titulo={
          painelAtivo === "cadastrar-usuario"
            ? "Cadastrar novo usuário"
            : painelAtivo === "criar-post"
              ? "Novo post"
              : painelAtivo === "detalhe-usuario"
                ? `${usuarioSelecionado?.user_metadata?.nome ?? ""} ${usuarioSelecionado?.user_metadata?.sobrenome ?? ""}`.trim()
                : "Enviar foto"
        }
        onFechar={() => setPainelAtivo(null)}
      >
        {painelAtivo === "cadastrar-usuario" && (
          <form onSubmit={handleCriarUsuario} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Nome
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Sobrenome (opcional)
              <input
                value={sobrenome}
                onChange={(e) => setSobrenome(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              E-mail
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Senha
              <input
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Papel
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              >
                <option value="user">Usuário</option>
                <option value="admin">Administrador</option>
              </select>
            </label>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPopupVinculo("monitor")}
                className="rounded-lg border border-forest-300 px-3 py-2 text-left text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
              >
                {vinculoMonitor ? "Editar vínculo de monitor" : "Marcar como monitor"}
              </button>
              {vinculoMonitor && (
                <p className="text-sm text-forest-600">{resumoVinculo(vinculoMonitor)}</p>
              )}

              <button
                type="button"
                onClick={() => setPopupVinculo("responsavel")}
                className="rounded-lg border border-forest-300 px-3 py-2 text-left text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
              >
                {vinculoResponsavel
                  ? "Editar vínculo de responsável legal"
                  : "Marcar como responsável legal"}
              </button>
              {vinculoResponsavel && (
                <p className="text-sm text-forest-600">{resumoVinculo(vinculoResponsavel)}</p>
              )}
            </div>

            {mensagem && <p className="text-sm text-forest-700">{mensagem}</p>}
            {avisos.length > 0 && (
              <ul className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                {avisos.map((aviso, indice) => (
                  <li key={indice}>{aviso}</li>
                ))}
              </ul>
            )}
            {erro && <p className="text-sm text-red-600">{erro}</p>}

            <button
              type="submit"
              disabled={enviando}
              className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
            >
              {enviando ? "Cadastrando..." : "Cadastrar"}
            </button>
          </form>
        )}

        <PopupVinculoPessoa
          papel={popupVinculo}
          aberto={popupVinculo !== null}
          vinculoAtual={popupVinculo === "monitor" ? vinculoMonitor : vinculoResponsavel}
          onConfirmar={(vinculo) => {
            if (popupVinculo === "monitor") setVinculoMonitor(vinculo);
            else setVinculoResponsavel(vinculo);
            setPopupVinculo(null);
          }}
          onFechar={() => setPopupVinculo(null)}
        />

        {painelAtivo === "enviar-foto" && (
          <FormularioEnviarFoto
            onSucesso={() => {
              setPainelAtivo(null);
              if (visaoCentral === "minhas-fotos") abrirMinhasFotos();
            }}
            onCancelar={() => setPainelAtivo(null)}
          />
        )}

        {painelAtivo === "criar-post" && (
          <FormularioPost
            modo="criar"
            onSucesso={() => setPainelAtivo(null)}
            onCancelar={() => setPainelAtivo(null)}
          />
        )}

        {painelAtivo === "detalhe-usuario" && usuarioSelecionado && (
          <DetalheVinculosUsuario
            usuarioId={usuarioSelecionado.id}
            nomeUsuario={`${usuarioSelecionado.user_metadata?.nome ?? ""} ${usuarioSelecionado.user_metadata?.sobrenome ?? ""}`.trim()}
          />
        )}
      </PainelDireito>
    </div>
  );
}

function PainelUsuario({ usuarioId }) {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [fotos, setFotos] = useState([]);
  const [carregandoFotos, setCarregandoFotos] = useState(false);

  const [visaoCentral, setVisaoCentral] = useState("inicio");
  const [painelAtivo, setPainelAtivo] = useState(null);

  useFecharComEsc(painelAtivo !== null, () => setPainelAtivo(null));

  useEffect(() => {
    setCarregando(true);
    Promise.all([
      api.get("/api/arvores"),
      api.get("/api/monitores"),
      api.get("/api/responsaveis"),
    ])
      .then(([resArvores, resMonitores, resResponsaveis]) => {
        const todas = resArvores.data.arvores ?? [];
        const monitores = resMonitores.data.dados ?? [];
        const responsaveis = resResponsaveis.data.dados ?? [];

        const minhaLinhaMonitor = monitores.find((m) => m.user_id === usuarioId);
        const minhaLinhaResponsavel = responsaveis.find(
          (r) => r.user_id === usuarioId,
        );

        setArvores(
          todas.filter(
            (arvore) =>
              arvore.cadastrado_por === usuarioId ||
              (minhaLinhaMonitor && arvore.id_monitor === minhaLinhaMonitor.id) ||
              (minhaLinhaResponsavel &&
                arvore.id_responsavel_legal === minhaLinhaResponsavel.id),
          ),
        );
      })
      .finally(() => setCarregando(false));
  }, [usuarioId]);

  async function abrirMinhasFotos() {
    setVisaoCentral("minhas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <nav className="grid grid-cols-2 gap-3 md:w-48">
        <IconButton
          icon={<IconeImagem />}
          label="Enviar foto"
          onClick={() => setPainelAtivo("enviar-foto")}
          active={painelAtivo === "enviar-foto"}
        />
        <IconButton
          icon={<IconeMinhasFotos />}
          label="Buscar suas fotos"
          onClick={abrirMinhasFotos}
          active={visaoCentral === "minhas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeArvore />}
          label="Cadastrar árvore"
          onClick={() => setVisaoCentral("cadastrar-arvore")}
          active={visaoCentral === "cadastrar-arvore"}
        />
        <IconButton
          icon={<IconeCasa />}
          label="Voltar à página inicial"
          onClick={() => setVisaoCentral("inicio")}
          active={visaoCentral === "inicio"}
          showPlus={false}
        />
      </nav>

      <div className="flex-1">
        {visaoCentral === "inicio" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Minhas árvores
            </h2>
            {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
          </section>
        )}

        {visaoCentral === "cadastrar-arvore" && <CadastroArvore />}

        {visaoCentral === "minhas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Suas fotos
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}
      </div>

      <PainelDireito
        aberto={painelAtivo !== null}
        titulo="Enviar foto"
        onFechar={() => setPainelAtivo(null)}
      >
        <FormularioEnviarFoto
          onSucesso={() => {
            setPainelAtivo(null);
            if (visaoCentral === "minhas-fotos") abrirMinhasFotos();
          }}
          onCancelar={() => setPainelAtivo(null)}
        />
      </PainelDireito>
    </div>
  );
}

export default function Perfil() {
  const { usuario, isAdmin, logout } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-forest-900">Meu perfil</h1>
          <p className="text-sm text-forest-600 sm:text-base">{usuario?.email}</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-forest-300 px-3 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
        >
          Sair
        </button>
      </div>

      {isAdmin ? <PainelAdmin /> : <PainelUsuario usuarioId={usuario.id} />}
    </div>
  );
}
