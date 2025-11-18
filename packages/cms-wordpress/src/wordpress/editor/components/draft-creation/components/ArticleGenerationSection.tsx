import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardBody, CardHeader } from '@wordpress/components';
import ArticleGeneratorComponent from '../../ArticleGeneratorComponent';
import { ArticleGenerationSectionProps } from '../types';

const ArticleGenerationSection: React.FC<ArticleGenerationSectionProps> = ({
  artifacts,
  onArticleGenerated,
}) => {
  const { t } = useTranslation();
  const completedArtifacts = artifacts.filter(
    (artifact) => artifact.status === 'completed'
  );

  if (completedArtifacts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-medium">
            {t('editor.article_generation_section.title')}
          </h3>
        </CardHeader>
        <CardBody>
          <div className="text-center py-8 text-gray-500">
            {t('editor.article_generation_section.asset_required_message')}
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h3 className="text-lg font-medium">
          {t('editor.article_generation_section.generate_article')}
        </h3>
      </CardHeader>
      <CardBody>
        <ArticleGeneratorComponent
          assets={completedArtifacts}
          onArticleGenerated={onArticleGenerated}
        />
      </CardBody>
    </Card>
  );
};

export default ArticleGenerationSection;
