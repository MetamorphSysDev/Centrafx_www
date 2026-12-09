import ErrorScreen from './ErrorScreen';

function ForbiddenPage() {
  return (
    <ErrorScreen
      codeKey="errors.forbidden.code"
      titleKey="errors.forbidden.title"
      bodyKey="errors.forbidden.body"
    />
  );
}

export default ForbiddenPage;
