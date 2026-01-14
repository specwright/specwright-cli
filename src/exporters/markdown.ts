import type { Document, Template } from '../models/index.js';

export type ExportOptions = {
  includeMetadata?: boolean | undefined;
  includeStatus?: boolean | undefined;
  includeToc?: boolean | undefined;
};

export class MarkdownExporter {
  private options: ExportOptions;

  constructor(options: ExportOptions = {}) {
    this.options = {
      includeMetadata: true,
      includeStatus: true,
      includeToc: false,
      ...options,
    };
  }

  export(document: Document, template?: Template): string {
    const parts: string[] = [];

    parts.push(this.renderTitle(document));

    if (this.options.includeMetadata) {
      parts.push(this.renderMetadata(document));
    }

    if (this.options.includeStatus) {
      parts.push(this.renderStatus(document));
    }

    if (this.options.includeToc && template) {
      parts.push(this.renderTableOfContents(document, template));
    }

    parts.push(this.renderSections(document, template));

    return parts.filter((p) => p.trim().length > 0).join('\n\n');
  }

  private renderTitle(document: Document): string {
    return `# ${document.title}`;
  }

  private renderMetadata(document: Document): string {
    const createdDate = new Date(document.createdAt).toLocaleDateString();
    const updatedDate = new Date(document.updatedAt).toLocaleDateString();

    let output = '---\n';
    output += `**Author:** ${document.authorId}\n`;
    output += `**Created:** ${createdDate}\n`;
    output += `**Updated:** ${updatedDate}\n`;
    output += `**Version:** ${document.version}\n`;
    output += '---';

    return output;
  }

  private renderStatus(document: Document): string {
    const statusLabels: Record<string, string> = {
      draft: 'Draft',
      problem_review: 'Problem Review',
      solution_review: 'Solution Review',
      approved: 'Approved',
      in_development: 'In Development',
      launched: 'Launched',
      archived: 'Archived',
    };

    const label = statusLabels[document.status] ?? document.status;
    return `**Status:** ${label}`;
  }

  private renderTableOfContents(document: Document, template: Template): string {
    let output = '## Table of Contents\n\n';

    for (const section of template.sections) {
      const hasContent = !!document.sections[section.id];
      const link = section.title.toLowerCase().replace(/\s+/g, '-');
      output += `- [${section.title}](#${link})`;
      if (!hasContent) {
        output += ' *(empty)*';
      }
      output += '\n';
    }

    return output;
  }

  private renderSections(document: Document, template?: Template): string {
    if (template) {
      return this.renderSectionsFromTemplate(document, template);
    }
    return this.renderSectionsFromDocument(document);
  }

  private renderSectionsFromTemplate(document: Document, template: Template): string {
    const parts: string[] = [];

    for (const section of template.sections) {
      const content = document.sections[section.id];

      parts.push(`## ${section.title}`);

      if (content && content.trim().length > 0) {
        parts.push(content.trim());
      } else if (section.required) {
        parts.push('*This section is required but has not been filled in yet.*');
      } else {
        parts.push('*No content provided.*');
      }
    }

    return parts.join('\n\n');
  }

  private renderSectionsFromDocument(document: Document): string {
    const parts: string[] = [];

    for (const [sectionId, content] of Object.entries(document.sections)) {
      const title = this.formatSectionTitle(sectionId);
      parts.push(`## ${title}`);

      if (content && content.trim().length > 0) {
        parts.push(content.trim());
      } else {
        parts.push('*No content provided.*');
      }
    }

    return parts.join('\n\n');
  }

  private formatSectionTitle(sectionId: string): string {
    return sectionId
      .split(/[-_]/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
}

export function exportToMarkdown(
  document: Document,
  template?: Template,
  options?: ExportOptions
): string {
  const exporter = new MarkdownExporter(options);
  return exporter.export(document, template);
}
