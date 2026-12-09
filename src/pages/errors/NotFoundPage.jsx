import ErrorScreen from './ErrorScreen';

function NotFoundPage() {
  return (
    <ErrorScreen
      codeKey="errors.notFound.code"
      titleKey="errors.notFound.title"
      bodyKey="errors.notFound.body"
    />
  );
}

export default NotFoundPage;
