import { useState } from "react";

const ABAS = [
  { id: "projeto", label: "Sobre o projeto" },
  { id: "parceiros", label: "Parceiros" },
  { id: "metas", label: "Metas" },
];

function AbaProjeto() {
  return (
    <>
      <div className="flex flex-col gap-4 text-forest-800">
        <p>
          Cada planta registrada nesta página representa muito mais do que
          uma vida em desenvolvimento. Ela simboliza uma história de
          cuidado, pertencimento e compromisso com o futuro.
        </p>

        <p>
          No Projeto Florescer do Amanhã – Semeando cuidado, meio ambiente e
          cidadania, cada semente é identificada desde o momento da
          semeadura, permitindo acompanhar sua trajetória desde a
          germinação, passando pelos cuidados nas estufas, até o plantio
          definitivo e seu desenvolvimento no ambiente natural.
        </p>

        <p>
          Esse registro fortalece o vínculo entre a criança, sua família, a
          escola e a comunidade, transformando o crescimento de cada planta
          em uma experiência educativa, afetiva e ambiental. Mais do que
          acompanhar o desenvolvimento de uma planta, cada participante
          acompanha o resultado de um gesto de responsabilidade, cuidado e
          esperança.
        </p>

        <p>
          Por meio deste sistema, é possível acessar informações sobre a
          espécie, a data da semeadura, o período de germinação, a evolução
          e o desenvolvimento da planta, os cuidados realizados e, de forma
          cronológica, todas as etapas do projeto. Esse acompanhamento
          garante transparência, organização e valorização de cada ciclo
          vivido.
        </p>

        <p>
          No Florescer do Amanhã, acreditamos que educar também é cultivar.
          Quando uma criança acompanha o desenvolvimento de uma planta, ela
          compreende que pequenas ações, realizadas com dedicação e
          continuidade, têm o poder de transformar pessoas, fortalecer
          comunidades e contribuir para a preservação do meio ambiente.
        </p>

        <p>
          O Florescer do Amanhã é um movimento que une educação, família,
          comunidade e sustentabilidade para formar cidadãos conscientes,
          promovendo o cuidado com a vida, o fortalecimento dos vínculos
          sociais e a construção de um futuro mais humano, solidário e
          ambientalmente responsável.
        </p>
      </div>

      <blockquote className="mt-8 border-l-4 border-forest-300 pl-4 italic text-forest-600">
        “Quem planta pertencimento hoje, fortalece o futuro das próximas
        gerações.”
      </blockquote>

      <div className="mt-10 border-t border-forest-200 pt-6">
        <p className="font-semibold text-forest-900">Milton Pinheiro Silva</p>
        <p className="text-sm text-forest-700">Psicólogo CRP 14/08189-0</p>
        <p className="text-sm text-forest-500">Idealizador</p>
        <p className="mt-2 text-sm text-forest-600">
          miltonpinheiro65@gmail.com
        </p>
      </div>
    </>
  );
}

function AbaParceiros() {
  const parceiros = [
    "Prefeitura Municipal de Figueirão/MS",
    "Secretaria Municipal de Educação e Esporte",
    "Secretaria Municipal de Turismo, Cultura e Meio Ambiente",
    "CMEI Francisco Rogério Barbosa Oliveira",
    "Casa da Memória",
  ];

  return (
    <div className="text-forest-800">
      <p className="mb-4">
        O Projeto Florescer do Amanhã conta com o apoio institucional de:
      </p>
      <ul className="flex flex-col gap-2">
        {parceiros.map((parceiro) => (
          <li
            key={parceiro}
            className="rounded-lg border border-forest-200 bg-white px-4 py-3"
          >
            {parceiro}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AbaMetas() {
  const metas = [
    "Envolver 41 crianças matriculadas no CMEI Francisco Rogério Barbosa Oliveira e suas famílias",
    "Produzir até 200 mudas de espécies nativas do Cerrado",
    "Realizar 22 oficinas e atividades educativas ao longo do período de execução",
    'Implantar o sistema "Árvore da Memória", com identificação das árvores por QR Code',
    "Contribuir para a arborização de espaços públicos do município de Figueirão/MS",
  ];

  return (
    <div className="text-forest-800">
      <h2 className="mb-3 text-xl font-bold text-forest-800">
        Metas da fase piloto (2026)
      </h2>
      <p className="mb-4">
        A fase piloto do projeto, iniciada em 2026, tem como metas:
      </p>
      <ul className="flex flex-col gap-2">
        {metas.map((meta) => (
          <li
            key={meta}
            className="rounded-lg border border-forest-200 bg-white px-4 py-3"
          >
            {meta}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SobreProjeto() {
  const [abaAtiva, setAbaAtiva] = useState("projeto");

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-forest-800 sm:text-3xl">
        Projeto Florescer do Amanhã
      </h1>

      <div className="mb-8 flex gap-2">
        {ABAS.map((aba) => (
          <button
            key={aba.id}
            onClick={() => setAbaAtiva(aba.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              abaAtiva === aba.id
                ? "bg-forest-700 text-white"
                : "bg-forest-100 text-forest-700 hover:bg-forest-200"
            }`}
          >
            {aba.label}
          </button>
        ))}
      </div>

      {abaAtiva === "projeto" && <AbaProjeto />}
      {abaAtiva === "parceiros" && <AbaParceiros />}
      {abaAtiva === "metas" && <AbaMetas />}
    </div>
  );
}
