import React from 'react';
import { slug } from './model.js';

export function Intro({ group, title, description, links = [] }) {
  return <div className="intro">
    <p className="crumb">Design system / {group}</p>
    <h1>{title}</h1>
    <p className="lead">{description}</p>
    {links.length > 0 && <nav className="page-links" aria-label="On this page">
      {links.map(([id, label]) => <a key={id} href={'#' + slug(title) + '/' + id}>{label}</a>)}
    </nav>}
  </div>;
}

export function Section({ id, title, children }) {
  return <section id={id}><h2>{title}</h2>{children}</section>;
}

export function Table({ headers, rows }) {
  return <div className="scroll" tabIndex={0} role="region" aria-label={headers[0] + ' table'}>
    <table>
      <thead><tr>{headers.map(value => <th key={value} scope="col">{value}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>
        {row.map((value, column) => <td key={column}>{value}</td>)}
      </tr>)}</tbody>
    </table>
  </div>;
}
